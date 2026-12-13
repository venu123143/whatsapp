import { useCallback, useRef, type ChangeEvent } from "react";

/**
 * Wraps a hidden `<input type="file">`: exposes a ref, an `openPicker` trigger,
 * and a change handler that resets the input so the same file can be re-picked.
 */
export function useFilePicker(onFileSelected: (file: File) => void | Promise<void>) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPicker = useCallback(() => inputRef.current?.click(), []);

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void onFileSelected(file);
    },
    [onFileSelected]
  );

  return { inputRef, openPicker, handleChange };
}
