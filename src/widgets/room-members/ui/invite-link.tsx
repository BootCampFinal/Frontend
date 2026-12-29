"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PrimaryButton } from "@/shared/ui";

const box = "h-[52px] w-full rounded-xl";

/** 초대 링크와 복사 버튼. 바탕색은 쓰는 곳에서 정한다. */
export function InviteLink({ code, className }: { code: string; className: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(0); // 복사한 횟수. 0이면 버튼이 「링크 복사하기」다
  const [blocked, setBlocked] = useState(false);
  const link = `${window.location.origin}/i/${code}`;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(0), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (blocked) input.current?.select();
  }, [blocked]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(copied + 1);
      setBlocked(false);
    } catch {
      setBlocked(true); // 브라우저가 막았거나 https가 아니다
      input.current?.select();
    }
  }

  return (
    <div className="w-full">
      <div className={`flex items-center gap-[9px] pr-1.5 pl-[15px] ${box} ${className}`}>
        <Image src="/images/icons/link-soft.svg" alt="" width={17} height={17} />
        <input
          ref={input}
          readOnly
          aria-label="초대 링크"
          value={blocked ? link : link.replace(/^https?:\/\//, "")}
          className="min-w-0 flex-1 rounded-sm bg-transparent text-body text-ellipsis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        />
        <PrimaryButton onClick={copy} className="h-10 min-w-[123px]">
          {copied ? "복사했어요" : "링크 복사하기"}
        </PrimaryButton>
      </div>
      <p role="status" className={blocked ? "mt-1.5 text-caption break-keep text-ink-soft" : "sr-only"}>
        {blocked && "자동으로 복사하지 못했어요. 골라 둔 주소를 직접 복사해 주세요."}
        {copied > 0 && "초대 링크를 복사했어요."}
      </p>
    </div>
  );
}

export function InviteLinkLoading({ className }: { className: string }) {
  return (
    <div role="status" className={`motion-safe:animate-pulse ${box} ${className}`}>
      <span className="sr-only">초대 링크를 불러오는 중이에요.</span>
    </div>
  );
}
