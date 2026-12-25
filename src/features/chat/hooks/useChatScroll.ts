import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import type { ChatMessage } from "@/types/models";

const TOP_LOAD_THRESHOLD_PX = 80;

interface UseChatScrollParams {
  roomId: string;
  messages: ChatMessage[];
  isSearchActive: boolean;
  hasMoreOlder: boolean;
  isFetchingOlder: boolean;
  onLoadOlder: () => Promise<unknown>;
}

export function useChatScroll({
  roomId,
  messages,
  isSearchActive,
  hasMoreOlder,
  isFetchingOlder,
  onLoadOlder,
}: UseChatScrollParams) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isScrolledUpRef = useRef(false);
  const prevRoomIdRef = useRef<string>(roomId);
  const prevMsgCountRef = useRef<number>(messages.length);
  const prevFirstMsgIdRef = useRef<string | undefined>(messages[0]?._id);
  const prependAnchorRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  const loadingOlderRef = useRef(false);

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

  const triggerLoadOlder = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !hasMoreOlder || isFetchingOlder || loadingOlderRef.current) {
      return;
    }
    loadingOlderRef.current = true;
    prependAnchorRef.current = {
      scrollHeight: el.scrollHeight,
      scrollTop: el.scrollTop,
    };
    void onLoadOlder().finally(() => {
      loadingOlderRef.current = false;
    });
  }, [hasMoreOlder, isFetchingOlder, onLoadOlder]);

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

    if (el.scrollTop <= TOP_LOAD_THRESHOLD_PX && !isSearchActive) {
      triggerLoadOlder();
    }
  }, [isSearchActive, triggerLoadOlder]);

  // Restore exact viewport position when an older cursor page prepends at top.
  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    const anchor = prependAnchorRef.current;
    const currentFirstId = messages[0]?._id;
    const didPrepend =
      anchor &&
      messages.length > prevMsgCountRef.current &&
      currentFirstId !== prevFirstMsgIdRef.current;

    if (el && didPrepend) {
      el.scrollTop = el.scrollHeight - anchor.scrollHeight + anchor.scrollTop;
      prependAnchorRef.current = null;
    }
  }, [messages]);

  useEffect(() => {
    const currentCount = messages.length;
    const roomChanged = prevRoomIdRef.current !== roomId;
    const currentFirstId = messages[0]?._id;
    const wasPrepend =
      prevFirstMsgIdRef.current &&
      currentFirstId &&
      currentFirstId !== prevFirstMsgIdRef.current &&
      currentCount > prevMsgCountRef.current;

    if (roomChanged) {
      prevRoomIdRef.current = roomId;
      prevMsgCountRef.current = currentCount;
      prevFirstMsgIdRef.current = currentFirstId;
      prependAnchorRef.current = null;
      scrollToBottom("instant");
      return;
    }

    // Initial page resolved right after switching to an uncached room.
    if (prevMsgCountRef.current === 0 && currentCount > 0) {
      prevMsgCountRef.current = currentCount;
      prevFirstMsgIdRef.current = currentFirstId;
      scrollToBottom("instant");
      return;
    }

    if (!wasPrepend && currentCount > prevMsgCountRef.current && !isSearchActive) {
      const addedCount = currentCount - prevMsgCountRef.current;
      const latestMessage = messages[currentCount - 1];

      if (!isScrolledUpRef.current || latestMessage?.isMyMsg) {
        scrollToBottom("smooth");
      } else {
        setNewBelowCount((prev) => prev + addedCount);
      }
    }

    prevMsgCountRef.current = currentCount;
    prevFirstMsgIdRef.current = currentFirstId;
  }, [roomId, messages, isSearchActive, scrollToBottom]);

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
    triggerLoadOlder,
  };
}
