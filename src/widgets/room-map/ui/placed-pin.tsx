import { useRef, useState, type PointerEvent } from "react";
import type { Tag } from "@/entities/place";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";
import { NO_DAY_COLOR, tagCodeOf } from "../model/room-pins";
import { MapPin } from "./map-pin";
import { PinOverlay } from "./pin-overlay";

type Props = {
  on: OpenMap;
  at: Point;
  tag?: Tag;
  onMove: (to: Point) => void;
  onDragging: (dragging: boolean) => void;
};

/** 방금 찍은 핀. 끌어서 자리를 맞춘다. 끄는 동안 원래 자리에는 흐린 핀이 남는다. */
export function PlacedPin({ on, at, tag, onMove, onDragging }: Props) {
  const start = useRef<{ x: number; y: number }>(undefined); // 누른 자리. 끌고 있지 않으면 없다
  const [moved, setMoved] = useState<{ x: number; y: number }>(); // 끌고 간 만큼
  const pin = { tagCode: tagCodeOf(tag), color: NO_DAY_COLOR, text: null, label: "찍은 핀" };

  function drag({ clientX, clientY }: PointerEvent) {
    if (!start.current) return;
    const tip = on.pointOf(at);
    const { width, height } = on.size();
    // 지도 밖으로 끌고 나가지 않게 한다
    setMoved({
      x: Math.max(0, Math.min(tip.x + clientX - start.current.x, width)) - tip.x,
      y: Math.max(0, Math.min(tip.y + clientY - start.current.y, height)) - tip.y,
    });
    onDragging(true);
  }

  function finish(drop: boolean) {
    start.current = undefined;
    if (!moved) return;
    const tip = on.pointOf(at);
    if (drop) onMove(on.pointAt({ x: tip.x + moved.x, y: tip.y + moved.y }));
    setMoved(undefined);
    onDragging(false);
  }

  return (
    <PinOverlay on={on} at={at} front>
      {moved && (
        <div aria-hidden className="absolute inset-0 opacity-35">
          <MapPin pin={pin} />
        </div>
      )}
      <div
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={drag}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        className="relative cursor-grab touch-none select-none active:cursor-grabbing"
        style={moved && { transform: `translate(${moved.x}px, ${moved.y}px)` }}
      >
        <MapPin pin={pin} title="여기" isNew />
      </div>
    </PinOverlay>
  );
}
