"use client";

import { useState } from "react";
import { LookingPin } from "./LookingPin";

/** 회의실이 하나도 없을 때의 S-02. */
export function EmptyRooms() {
  const [pressed, setPressed] = useState(false);

  return (
    <section className="flex flex-col items-center text-center">
      <LookingPin className="h-[252px] w-[263px] max-w-full" />
      <h1 className="mt-6 text-notice font-bold text-ink-strong">아직 회의실이 없어요</h1>
      <p className="mt-2 break-keep text-body text-ink-soft">회의실을 만들고 링크를 보내면 바로 함께 짤 수 있어요.</p>
      <button
        type="button"
        onClick={() => setPressed(true)}
        className="mt-[26px] flex h-11 cursor-pointer items-center gap-[7px] rounded-xl bg-navy px-[18px] text-body font-bold text-white transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M3.75 9H14.25M9 3.75V14.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        첫 회의실 만들기
      </button>
      {/* 회의실 만들기 화면(S-03)이 생기면 지우고 그 화면을 연다 */}
      <p
        role="status"
        className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 text-label font-bold whitespace-nowrap text-white empty:hidden"
      >
        {pressed && "회의실 만들기 화면은 아직 준비 중이에요."}
      </p>
    </section>
  );
}
