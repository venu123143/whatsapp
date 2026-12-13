import { useCallback, useRef, useState } from "react";

interface Point {
  x: number;
  y: number;
}

/**
 * Pure React 19 pointer-events drag hook supporting mouse, touch, and pen without findDOMNode.
 */
export function useDraggable(initialPosition: Point = { x: 0, y: 0 }) {
  const [position, setPosition] = useState<Point>(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const dragOriginRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(null);

  const resetPosition = useCallback(() => {
    setPosition({ x: 0, y: 0 });
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
      dragOriginRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        startX: position.x,
        startY: position.y,
      };
    },
    [position.x, position.y]
  );

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (!dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.pointerX;
    const dy = event.clientY - dragOriginRef.current.pointerY;
    setPosition({
      x: dragOriginRef.current.startX + dx,
      y: dragOriginRef.current.startY + dy,
    });
  }, []);

  const onPointerUp = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragOriginRef.current = null;
    setIsDragging(false);
  }, []);

  return {
    position,
    isDragging,
    resetPosition,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}
