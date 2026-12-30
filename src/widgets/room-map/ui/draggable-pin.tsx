import { useEffect, useEffectEvent, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";

type Props = {
  on: OpenMap;
  at: Point;
  /** 끄는 동안 원래 자리에 흐리게 남는 핀 */
  left: ReactNode;
  disabled?: boolean;
  onMove: (to: Point) => void;
  onDragging: (dragging: boolean) => void;
  children: ReactNode;
};

const SLIGHTLY = 5; // 이만큼은 움직여야 끄는 것이다. 누르기만 한 것과 가른다

/** 핀을 끌어서 자리를 맞춘다. `PinOverlay` 안에 그린다. */
export function DraggablePin({ on, at, left, disabled = false, onMove, onDragging, children }: Props) {
  const start = useRef<{ x: number; y: number; tip: { x: number; y: number } }>(undefined); // 누른 자리와 그때 핀 끝의 자리. 누르고 있지 않으면 없다
  const [to, setTo] = useState<{ x: number; y: number }>(); // 끌고 간 자리
  const held = disabled ? undefined : to;
  const tip = held && on.pointOf(at);

  function drag({ clientX, clientY }: PointerEvent) {
    if (!start.current || disabled) return;
    const { x, y, tip } = start.current;
    if (!to && Math.hypot(clientX - x, clientY - y) < SLIGHTLY) return;
    const { width, height } = on.size();
    // 지도 밖으로 끌고 나가지 않게 한다
    setTo({ x: Math.max(0, Math.min(tip.x + clientX - x, width)), y: Math.max(0, Math.min(tip.y + clientY - y, height)) });
    onDragging(true);
  }

  function finish(drop: boolean) {
    start.current = undefined;
    if (!to) return;
    if (drop && !disabled) onMove(on.pointAt(to));
    setTo(undefined);
    onDragging(false);
  }

  // 끄는 사이 다른 사람이 지우면 놓을 때를 알 수 없다
  const vanish = useEffectEvent(() => onDragging(false));
  useEffect(() => () => vanish(), []);

  return (
    <>
      {held && (
        <div aria-hidden className="absolute inset-0 opacity-35">
          {left}
        </div>
      )}
      <div
        onPointerDown={(event) => {
          if (event.button !== 0 || disabled) return;
          // 감싼 칸에 걸면 누르기만 했을 때 안의 버튼이 눌리지 않는다
          (event.target as Element).setPointerCapture(event.pointerId);
          start.current = { x: event.clientX, y: event.clientY, tip: on.pointOf(at) };
        }}
        onPointerMove={drag}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        className={disabled ? "relative" : "relative cursor-grab touch-none select-none active:cursor-grabbing **:cursor-[inherit]"}
        style={held && tip && { transform: `translate(${held.x - tip.x}px, ${held.y - tip.y}px)` }}
      >
        {children}
      </div>
    </>
  );
}
