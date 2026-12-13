import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  ChatConversationPane,
  ChatSidebar,
  DeleteMessageDialog,
  EditMessageDialog,
  WelcomeEmptyPane,
} from "@/features/chat/components";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useAppSelector } from "@/store";
import { selectActiveConnection } from "@/store/selectors";

export function ChatWorkspacePage() {
  const isMobile = useIsMobile();
  const activeConnection = useAppSelector(selectActiveConnection);
  const { RESIZABLE_LAYOUT } = CHAT_UI_CONSTANTS;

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
            defaultSize={RESIZABLE_LAYOUT.SIDEBAR_DEFAULT}
            minSize={RESIZABLE_LAYOUT.SIDEBAR_MIN}
            maxSize={RESIZABLE_LAYOUT.SIDEBAR_MAX}
            className="min-w-[290px]"
          >
            <ChatSidebar />
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize={RESIZABLE_LAYOUT.MAIN_DEFAULT}>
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
