import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import type { ChatConnection } from "@/types/models";

interface UseChatScrollParams {
  connection: ChatConnection;
  isSearchActive: boolean;
}

export function useChatScroll({
  connection,
  isSearchActive,
}: UseChatScrollParams) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isScrolledUpRef = useRef(false);
  const prevRoomIdRef = useRef<string>(connection.room_id);
  const prevMsgCountRef = useRef<number>(connection.messages?.length ?? 0);

  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [newBelowCount, setNewBelowCount] = useState(0);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isScrolledUpRef.current = false;
    setShowScrollBottom(false);
    setNewBelowCount(0);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp =
      distanceFromBottom > CHAT_UI_CONSTANTS.SCROLL_UP_THRESHOLD_PX;

    isScrolledUpRef.current = scrolledUp;
    setShowScrollBottom(scrolledUp);
    if (!scrolledUp) {
      setNewBelowCount(0);
    }
  }, []);

  useEffect(() => {
    const currentCount = connection.messages?.length ?? 0;
    const roomChanged = prevRoomIdRef.current !== connection.room_id;

    if (roomChanged) {
      prevRoomIdRef.current = connection.room_id;
      prevMsgCountRef.current = currentCount;
      scrollToBottom("instant");
      return;
    }

    if (currentCount > prevMsgCountRef.current && !isSearchActive) {
      const addedCount = currentCount - prevMsgCountRef.current;
      const latestMessage = connection.messages?.[currentCount - 1];

      if (!isScrolledUpRef.current || latestMessage?.isMyMsg) {
        scrollToBottom("smooth");
      } else {
        setNewBelowCount((prev) => prev + addedCount);
      }
    }

    prevMsgCountRef.current = currentCount;
  }, [
    connection.room_id,
    connection.messages,
    isSearchActive,
    scrollToBottom,
  ]);

  const jumpToReplyMessage = useCallback((replyId: string) => {
    const targetEl = document.getElementById(`msg-${replyId}`);
    if (!targetEl || !scrollContainerRef.current) return;
    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    targetEl.classList.add("bg-primary/20");
    window.setTimeout(() => {
      targetEl.classList.remove("bg-primary/20");
    }, CHAT_UI_CONSTANTS.REPLY_HIGHLIGHT_DURATION_MS);
  }, []);

  return {
    scrollContainerRef,
    showScrollBottom,
    newBelowCount,
    scrollToBottom,
    handleScroll,
    jumpToReplyMessage,
  };
}
