import { useMemo } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ChatConversationPane } from "@/features/chat/components/ChatConversationPane";
import { ChatSidebar } from "@/features/chat/components/ChatSidebar";
import { DeleteMessageDialog } from "@/features/chat/components/DeleteMessageDialog";
import { EditMessageDialog } from "@/features/chat/components/EditMessageDialog";
import { WelcomeEmptyPane } from "@/features/chat/components/WelcomeEmptyPane";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useAppSelector } from "@/store";

export function ChatWorkspacePage() {
  const isMobile = useIsMobile();
  const { connections, activeRoomId } = useAppSelector((s) => s.chat);

  const activeConnection = useMemo(
    () => connections.find((c) => c.room_id === activeRoomId) ?? null,
    [connections, activeRoomId]
  );

  return (
    <div className="h-full w-full overflow-hidden">
      {isMobile ? (
        activeConnection ? (
          <ChatConversationPane connection={activeConnection} />
        ) : (
          <ChatSidebar />
        )
      ) : (
        <ResizablePanelGroup direction="horizontal" className="h-full w-full">
          <ResizablePanel
            defaultSize={32}
            minSize={24}
            maxSize={46}
            className="min-w-[290px]"
          >
            <ChatSidebar />
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize={68}>
            {activeConnection ? (
              <ChatConversationPane connection={activeConnection} />
            ) : (
              <WelcomeEmptyPane />
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      <EditMessageDialog />
      <DeleteMessageDialog />
    </div>
  );
}

export default ChatWorkspacePage;
