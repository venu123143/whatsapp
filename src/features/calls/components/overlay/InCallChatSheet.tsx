import { useState } from "react";
import { SendHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { BubbleTail } from "@/features/chat/components/message/BubbleTail";
import { cn } from "@/lib/utils/cn";
import type { InCallChatMessage } from "@/types/models";

interface InCallChatSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messages: InCallChatMessage[];
  onSendMessage: (text: string) => void;
}

export function InCallChatSheet({
  open,
  onOpenChange,
  messages,
  onSendMessage,
}: InCallChatSheetProps) {
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(draft);
    setDraft("");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="p-0 flex flex-col w-full sm:max-w-sm"
      >
        <SheetHeader className="px-4 py-4">
          <SheetTitle>In-Call Messages</SheetTitle>
          <SheetDescription>
            Messages sent over peer-to-peer WebRTC DataChannel vanish when the
            call ends.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 p-4">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-12">
              No messages in this call yet.
            </p>
          ) : (
            <div className="space-y-2.5 px-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "flex",
                    m.sender === "local" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "relative max-w-[82%] rounded-lg px-3 py-2 text-sm shadow-sm",
                      m.sender === "local"
                        ? "bg-bubble-outgoing text-bubble-outgoing-foreground rounded-tr-none"
                        : "bg-bubble-incoming text-bubble-incoming-foreground rounded-tl-none"
                    )}
                  >
                    <BubbleTail
                      direction={m.sender === "local" ? "outgoing" : "incoming"}
                    />
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t p-3 pb-safe"
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Send a quick note..."
          />
          <Button type="submit" size="icon" disabled={!draft.trim()}>
            <SendHorizontalIcon className="size-4" />
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
