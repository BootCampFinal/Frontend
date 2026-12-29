"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { RoomPin } from "../model/room-pins";
import { drop, float } from "./pin-motion";
import { Sparkles } from "./sparkles";
import { TagIcon } from "./tag-icon";

type MapPinProps = {
  pin: Pick<RoomPin, "tagCode" | "color" | "text" | "label">;
  /** 지도에서 몇 번째 핀인지. 핀마다 어긋나게 오르내리게 한다. */
  index?: number;
  /** 방금 담은 곳이면 위에서 떨어져 꽂힌다. */
  isNew?: boolean;
  /** 누른 핀. 커지고 위에 이 이름표가 붙는다. */
  title?: string;
  /** 없으면 누를 수 없는 그림이다. */
  onPick?: () => void;
};

/** 피그마의 「지도 핀」 기본 상태. 36×50이고 뾰족한 끝이 (18, 48)이다. */
export function MapPin({ pin, index = 0, isNew = false, title, onPick }: MapPinProps) {
  const floatRef = useRef<HTMLSpanElement>(null);
  const dropRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const animation = floatRef.current ? float(floatRef.current, index) : undefined;
    return () => animation?.cancel();
  }, [index]);

  // 제자리에 있는 핀이 한 번 보였다가 위로 튀지 않게, 그리기 전에 시작한다
  useLayoutEffect(() => {
    const animation = isNew && dropRef.current ? drop(dropRef.current) : undefined;
    return () => animation?.cancel();
  }, [isNew]);

  const drawing = (
    <>
      {title && (
        <span className="absolute bottom-[75px] left-1/2 flex h-[34px] max-w-60 -translate-x-1/2 items-center rounded-full bg-white px-[13px] text-[15.5px] font-black text-ink-strong shadow-[0_2px_4px_#1b1e2a1f,0_8px_18px_#1b1e2a29]">
          <span className="truncate">{title}</span>
        </span>
      )}
      {isNew && <Sparkles />}
      <span
        className={`block origin-[50%_96%] transition-transform motion-reduce:transition-none ${title ? "scale-140 drop-shadow-[0_6px_8px_#1b1e2a33]" : ""}`}
      >
        <span ref={floatRef} className="block">
          <span ref={dropRef} className="block origin-[50%_96%]">
            <PinShape {...pin} />
          </span>
        </span>
      </span>
    </>
  );

  if (!onPick) {
    return (
      <div role="img" aria-label={pin.label} className="relative h-12.5 w-9">
        {drawing}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={pin.label}
      aria-expanded={title !== undefined}
      onClick={onPick}
      className="relative block h-12.5 w-9 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-navy"
    >
      {drawing}
    </button>
  );
}

/** 흰 동그라미(너비 21.2) 안에 들어가게 「2일」과 「10일」은 작게 쓴다. */
function textSize(text: string) {
  if (!text.endsWith("일")) return 13;
  return text.length === 2 ? 11.4 : 9;
}

function PinShape({ tagCode, color, text }: Pick<RoomPin, "tagCode" | "color" | "text">) {
  return (
    <svg viewBox="0 0 36 50" className="block h-12.5 w-9 overflow-visible">
      <path
        d="M18 46C14 40 2 29 2 18A16 16 0 0 1 34 18C34 29 22 40 18 46Z"
        fill={color}
        stroke="#fff"
        strokeWidth="2.8"
      />
      <circle cx="18" cy="18" r="10.6" fill="#fff" />
      {text === null ? (
        <TagIcon code={tagCode} x={11} y={11} size={14} strokeWidth={1.3} />
      ) : (
        <>
          <text x="18" y="22.25" textAnchor="middle" fontSize={textSize(text)} className="fill-navy font-bold">
            {text}
          </text>
          <circle cx="31" cy="5" r="8.25" fill="#fff" stroke={color} strokeWidth="1.5" />
          <TagIcon code={tagCode} x={25.5} y={-0.5} size={11} strokeWidth={1.2} />
        </>
      )}
    </svg>
  );
}
