export type FormatActionId = "bold" | "italic" | "strike" | "inlineCode" | "codeBlock";

export interface FormatActionSpec {
  id: FormatActionId;
  label: string;
  shortcutLabel: string;
  prefix: string;
  suffix: string;
  placeholder: string;
  block?: boolean;
}

export const FORMAT_ACTIONS: readonly FormatActionSpec[] = [
  { id: "bold", label: "Bold", shortcutLabel: "Ctrl+B", prefix: "*", suffix: "*", placeholder: "bold text" },
  { id: "italic", label: "Italic", shortcutLabel: "Ctrl+I", prefix: "_", suffix: "_", placeholder: "italic text" },
  { id: "strike", label: "Strikethrough", shortcutLabel: "Ctrl+Shift+X", prefix: "~", suffix: "~", placeholder: "strikethrough" },
  { id: "inlineCode", label: "Inline code", shortcutLabel: "Ctrl+E", prefix: "`", suffix: "`", placeholder: "code" },
  { id: "codeBlock", label: "Code block", shortcutLabel: "Ctrl+Shift+C", prefix: "```\n", suffix: "\n```", placeholder: "code", block: true },
] as const;

export function getFormatAction(id: FormatActionId): FormatActionSpec {
  return FORMAT_ACTIONS.find((item) => item.id === id) as FormatActionSpec;
}

export interface FormatResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Wraps (or unwraps when already surrounded) the active selection with a formatting marker.
 */
export function applyTextFormat(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  action: FormatActionSpec
): FormatResult {
  const before = value.slice(0, selectionStart);
  const selected = value.slice(selectionStart, selectionEnd);
  const after = value.slice(selectionEnd);

  // Toggle off if the selection itself is already wrapped in prefix/suffix.
  if (
    selected.length >= action.prefix.length + action.suffix.length &&
    selected.startsWith(action.prefix) &&
    selected.endsWith(action.suffix)
  ) {
    const inner = selected.slice(action.prefix.length, selected.length - action.suffix.length);
    return {
      value: `${before}${inner}${after}`,
      selectionStart,
      selectionEnd: selectionStart + inner.length,
    };
  }

  // Toggle off if the markers immediately surround the selection.
  if (before.endsWith(action.prefix) && after.startsWith(action.suffix)) {
    const nextBefore = before.slice(0, -action.prefix.length);
    const nextAfter = after.slice(action.suffix.length);
    return {
      value: `${nextBefore}${selected}${nextAfter}`,
      selectionStart: nextBefore.length,
      selectionEnd: nextBefore.length + selected.length,
    };
  }

  const content = selected || action.placeholder;
  const needsLeadingNewline = Boolean(action.block && before.length > 0 && !before.endsWith("\n"));
  const needsTrailingNewline = Boolean(action.block && after.length > 0 && !after.startsWith("\n"));
  const prefix = `${needsLeadingNewline ? "\n" : ""}${action.prefix}`;
  const suffix = `${action.suffix}${needsTrailingNewline ? "\n" : ""}`;
  const start = before.length + prefix.length;

  return {
    value: `${before}${prefix}${content}${suffix}${after}`,
    selectionStart: start,
    selectionEnd: start + content.length,
  };
}

export function resolveFormatShortcut(event: {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  key: string;
}): FormatActionId | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (!event.shiftKey && key === "b") return "bold";
  if (!event.shiftKey && key === "i") return "italic";
  if (!event.shiftKey && key === "e") return "inlineCode";
  if (event.shiftKey && key === "x") return "strike";
  if (event.shiftKey && key === "c") return "codeBlock";
  return null;
}

const LANGUAGE_HINTS: readonly { lang: string; pattern: RegExp }[] = [
  { lang: "ts", pattern: /\b(interface|type\s+\w+\s*=|implements|readonly|as\s+\w+|:\s*(string|number|boolean|void|Promise<))/m },
  { lang: "jsx", pattern: /<\/?[A-Z][A-Za-z0-9]*[\s/>]|className=/m },
  { lang: "js", pattern: /\b(const|let|var|function|async|await|console\.log|export\s+(default|const|function)|import\s+.+\s+from)\b/m },
  { lang: "python", pattern: /^\s*(def\s+\w+\(|class\s+\w+|from\s+\w+\s+import|import\s+\w+|if\s+__name__\s*==)/m },
  { lang: "sql", pattern: /\b(SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE)\b/im },
  { lang: "html", pattern: /<\/?(div|span|html|head|body|script|style|section|button|input|form)\b/im },
  { lang: "css", pattern: /^\s*[.#]?[\w-]+\s*\{[^}]*:[^;]+;/m },
  { lang: "bash", pattern: /^\s*(#!\/bin\/|npm\s+|pnpm\s+|yarn\s+|git\s+|curl\s+|docker\s+|sudo\s+|export\s+[A-Z_]+=)/m },
];

const CODE_SIGNAL_PATTERNS: readonly RegExp[] = [
  /=>/,
  /[;{}]\s*$/m,
  /\b(const|let|var|function|return|import|export|class|interface|type|def|elif|public|private|async|await|try|catch|throw|finally)\b/,
  /^\s{2,}\S/m,
  /^\t+\S/m,
  /(\+\+|--|===|!==|&&|\|\|)/,
  /\w+\.\w+\([^)]*\)/,
  /<\/?[a-zA-Z][\w-]*(\s+[^>]*)?\/?>/,
  /\b(SELECT|INSERT|UPDATE|DELETE|WHERE|JOIN|GROUP BY)\b/i,
  /^\s*(\/\/|\/\*|\*\/|#\s|\$\s)/m,
];

export interface CodeDetectionResult {
  isCode: boolean;
  language: string;
}

/**
 * Heuristic detector for pasted multi-line code or JSON snippets.
 * Avoids false positives on regular prose by requiring either valid multi-line JSON
 * or multiple strong programming syntax signals.
 */
export function detectPastedCode(raw: string): CodeDetectionResult {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("```") || trimmed.includes("```")) {
    return { isCode: false, language: "" };
  }

  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return { isCode: false, language: "" };
  }

  // Valid multi-line JSON object/array is unmistakably structured code.
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      JSON.parse(trimmed);
      return { isCode: true, language: "json" };
    } catch {
      // Fall through to generic syntax scoring.
    }
  }

  let score = 0;
  for (const pattern of CODE_SIGNAL_PATTERNS) {
    if (pattern.test(trimmed)) score += 1;
  }

  const indentedLines = lines.filter((line) => /^( {2,}|\t+)/.test(line)).length;
  if (indentedLines >= 2) score += 1;

  if (score < 2) {
    return { isCode: false, language: "" };
  }

  const detectedLang = LANGUAGE_HINTS.find((entry) => entry.pattern.test(trimmed))?.lang ?? "";
  return { isCode: true, language: detectedLang };
}

export function wrapInCodeBlock(code: string, language = ""): string {
  const normalized = code.replace(/\r\n/g, "\n").replace(/\n+$/, "");
  return `\`\`\`${language}\n${normalized}\n\`\`\``;
}
