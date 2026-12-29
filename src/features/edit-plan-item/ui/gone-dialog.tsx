"use client";

import { useRef, useState } from "react";
import { Dialog, DialogHeader, PrimaryButton } from "@/shared/ui";

type Props = {
  name: string;
  /** 이 창에서 고친 메모. 고치지 않았거나 비웠으면 보여 줄 것이 없다. */
  memo?: string;
  onClose: () => void;
};

/** 고치던 것을 다른 사람이 일정에서 뺐다고 알리는 창. */
export function GoneDialog({ name, memo, onClose }: Props) {
  const text = useRef<HTMLParagraphElement>(null);
  const [copied, setCopied] = useState<"done" | "blocked">();

  async function copy() {
    try {
      await navigator.clipboard.writeText(memo!);
      setCopied("done");
    } catch {
      setCopied("blocked"); // 브라우저가 막았거나 https가 아니다
      window.getSelection()?.selectAllChildren(text.current!);
    }
  }

  return (
    <Dialog onClose={onClose} labelledBy="gone-title" sheet className="bg-white sm:w-[500px]">
      <DialogHeader id="gone-title" title="다른 사람이 이 장소를 먼저 뺐어요" sheet onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-[18px] px-4 pt-[18px] pb-[38px] sm:px-[31px] sm:pb-[31px]">
        <p className="shrink-0 text-body break-keep text-ink-soft">
          {memo ? "고치던 메모는 저장하지 못했어요. 필요하면 복사해 두세요." : "이제 일정에 없어서 시각과 메모를 적을 수 없어요."}
        </p>
        {memo && (
          <div className="flex min-h-0 flex-col gap-[3px] overflow-y-auto rounded-xl bg-tile px-[15px] py-[13px]">
            <p className="text-caption break-words text-ink-soft">{name} 메모</p>
            <p ref={text} className="text-body break-words whitespace-pre-wrap">
              {memo}
            </p>
          </div>
        )}
        <div className="flex shrink-0 gap-[9px]">
          {memo && (
            <PrimaryButton tone="outline" icon="copy" onClick={copy} className="h-[52px] flex-1">
              {copied === "done" ? "복사했어요" : "메모 복사하기"}
            </PrimaryButton>
          )}
          <PrimaryButton onClick={onClose} className="h-[52px] flex-1">
            닫기
          </PrimaryButton>
        </div>
        {memo && (
          <p role="status" className={copied === "blocked" ? "text-caption break-keep text-ink-soft" : "sr-only"}>
            {copied === "done" && "메모를 복사했어요."}
            {copied === "blocked" && "자동으로 복사하지 못했어요. 골라 둔 메모를 직접 복사해 주세요."}
          </p>
        )}
      </div>
    </Dialog>
  );
}
