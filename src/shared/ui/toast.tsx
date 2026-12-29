"use client";

import Image from "next/image";
import { useEffect } from "react";

/** `onRetry`가 있으면 실패를 알리는 것이고 「다시 하기」 버튼이 붙는다. `icon`은 성공을 알릴 때 글 앞에 붙는 그림이다. `stays`면 저절로 사라지지 않는다. */
export type ToastContent = { text: string; icon?: "minus-white" | "trash-white"; stays?: boolean; onRetry?: () => void };

type Props = { toast?: ToastContent; onToast: (toast?: ToastContent) => void };

/** 화면 아래에 잠깐 떴다가 사라지는 알림. 한 번에 하나만 보인다. */
export function Toast({ toast, onToast }: Props) {
  useEffect(() => {
    if (!toast || toast.stays) return;
    const timer = setTimeout(() => onToast(undefined), toast.onRetry ? 10_000 : 3_000);
    return () => clearTimeout(timer);
  }, [toast, onToast]);

  // 화면 읽기 프로그램이 읽도록 알림이 없을 때도 자리는 그려 둔다
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-9 flex justify-center">
      {toast?.onRetry && (
        <div className="pointer-events-auto flex min-h-[52px] items-center gap-3 rounded-[14px] bg-navy py-2 pr-2 pl-[18px] shadow-dialog">
          <Image src="/images/icons/warning-white.svg" alt="" width={18} height={18} />
          <p className="text-label font-bold break-keep text-white">{toast.text}</p>
          <button
            type="button"
            onClick={toast.onRetry}
            className="h-9 shrink-0 cursor-pointer rounded-[10px] bg-white px-3.5 text-label font-bold text-navy hover:bg-navy-soft focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-navy max-sm:h-11"
          >
            다시 하기
          </button>
        </div>
      )}
      {toast && !toast.onRetry && (
        <div
          className={`flex min-w-0 items-center gap-3 bg-navy py-3.5 text-white shadow-dialog ${toast.icon ? "min-h-[52px] rounded-[14px] px-[18px]" : toast.stays ? "min-h-[52px] rounded-[14px] px-5" : "rounded-xl px-5"}`}
        >
          {toast.icon && <Image src={`/images/icons/${toast.icon}.svg`} alt="" width={18} height={18} />}
          <p className="min-w-0 text-label font-bold break-words break-keep">{toast.text}</p>
        </div>
      )}
    </div>
  );
}
