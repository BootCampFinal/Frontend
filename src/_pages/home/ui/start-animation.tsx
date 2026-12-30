"use client";

import { type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";
import { claimStart, COVER_EARLY } from "../model/start-seen";
import { playStart, type StartParts } from "./play-start";

/**
 * 첫 주소를 열 때 탭마다 한 번 나오는 시작 애니메이션. 끝나면 children이 아래에서 올라온다.
 * 누르거나 키를 누르면 바로 건너뛴다. 읽어 주는 프로그램에는 children만 들린다.
 * `onEnd`는 끝났거나 건너뛰었을 때, 이미 봐서 나오지 않을 때 불린다.
 */
export function StartAnimation({ children, onEnd }: { children: ReactNode; onEnd: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const playing = useRef<boolean>(undefined);
  const end = useEffectEvent(onEnd);

  useLayoutEffect(() => {
    const parts = findParts(root.current!);
    const late = parts.cover.dataset.start === "late";
    parts.cover.dataset.start = "ready";
    playing.current ??= claimStart() && !late;
    if (!playing.current) {
      parts.cover.hidden = true;
      return end();
    }
    return playStart(parts, () => {
      playing.current = false;
      end();
    });
  }, []);

  return (
    <div ref={root}>
      <div data-part="cover" hidden suppressHydrationWarning aria-hidden className="fixed inset-0 z-40 bg-[#fff4e2]">
        <div data-part="wave" className="absolute inset-0 bg-[#ffd9c7] [clip-path:circle(0)]" />
      </div>
      <script
        // 화면을 옮겨 와서 브라우저가 그릴 때는 필요 없다
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: COVER_EARLY }}
      />
      <div className="relative overflow-clip">
        <div data-part="page" className="min-h-dvh bg-white">
          {children}
        </div>
      </div>
      <div
        data-part="front"
        hidden
        aria-hidden
        className="pointer-events-none fixed inset-0 z-60 overflow-hidden text-center font-bold break-keep text-[#232a69]"
      >
        <canvas data-part="canvas" className="absolute inset-0 size-full" />
        <div data-part="word" className="invisible absolute inset-x-0 mx-auto">
          <svg viewBox="905 88 1171 594" className="w-full overflow-visible fill-current">
            <g>
              <path
                fillRule="evenodd"
                d="M985 127H1226a70 70 0 0 1 70 70V528a70 70 0 0 1-70 70H985a70 70 0 0 1-70-70V197a70 70 0 0 1 70-70ZM1063 242a20 20 0 0 0-20 20V462a20 20 0 0 0 20 20h74a20 20 0 0 0 20-20V262a20 20 0 0 0-20-20Z"
              />
              <rect x="1344" y="99" width="142" height="561" rx="62" />
            </g>
            <g>
              <path d="M1575 115H1830a51 51 0 0 1 0 103H1767C1770 262 1810 293 1855 312C1905 335 1893 402 1830 402C1780 402 1735 375 1701 340C1680 370 1630 417 1570 417C1497 417 1495 345 1548 320C1592 298 1626 268 1632 219H1575a51 51 0 0 1 0-104Z" />
              <path d="M1983 98h27a54 54 0 0 1 54 54V356a54 54 0 0 1-54 54h-27a54 54 0 0 1-54-54V311h-38a46 46 0 0 1 0-93h38V152a54 54 0 0 1 54-54Z" />
              <path
                fillRule="evenodd"
                d="M1804 411c170 0 262 45 262 131s-92 130-262 130s-262-44-262-130s92-131 262-131ZM1802 496c-66 0-114 14-114 42s48 42 114 42s115-14 115-42s-49-42-115-42Z"
              />
            </g>
          </svg>
        </div>
        <div data-part="say" className="invisible absolute inset-x-0 leading-[1.4] tracking-[-0.01em] whitespace-nowrap">
          <div>어디 갈지부터</div>
          <div data-part="then">근사한 여행까지</div>
        </div>
      </div>
    </div>
  );
}

function findParts(root: HTMLElement) {
  const named = [...root.querySelectorAll<HTMLElement>("[data-part]")].map((part) => [part.dataset.part, part]);
  const parts = Object.fromEntries(named) as StartParts;
  return { ...parts, letters: [...parts.word.querySelectorAll("g")] };
}
