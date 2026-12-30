"use client";

import { useRef, useState } from "react";
import { withObject } from "@/shared/lib";
import { Dialog, DialogHeader } from "./dialog";
import { PrimaryButton } from "./primary-button";

type Props = {
  title: string;
  /** 장소 이름 */
  name: string;
  /** 적던 것. 「메모」 */
  what: string;
  /** 이 창에서 고친 글. 고치지 않았거나 비웠으면 보여 줄 것이 없다. */
  text?: string;
  /** 보여 줄 글이 없을 때의 안내 */
  detail: string;
  onClose: () => void;
};

/** 고치던 것을 다른 사람이 빼거나 지웠다고 알리는 창. 적던 글은 복사할 수 있다. */
export function GoneDialog({ title, name, what, text, detail, onClose }: Props) {
  const written = useRef<HTMLParagraphElement>(null);
  const [copied, setCopied] = useState<"done" | "blocked">();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text!);
      setCopied("done");
    } catch {
      setCopied("blocked"); // 브라우저가 막았거나 https가 아니다
      window.getSelection()?.selectAllChildren(written.current!);
    }
  }

  return (
    <Dialog onClose={onClose} labelledBy="gone-title" sheet className="bg-white sm:w-[500px]">
      <DialogHeader id="gone-title" title={title} sheet onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-[18px] px-4 pt-[18px] pb-[38px] sm:px-[31px] sm:pb-[31px]">
        <p className="shrink-0 text-body break-keep text-ink-soft">
          {text ? `적은 ${what}도 함께 사라졌어요. 필요하면 복사해 두세요.` : detail}
        </p>
        {text && (
          <div className="flex min-h-0 flex-col gap-[3px] overflow-y-auto rounded-xl bg-tile px-[15px] py-[13px]">
            <p className="text-caption break-words text-ink-soft">
              {name} {what}
            </p>
            <p ref={written} className="text-body break-words whitespace-pre-wrap">
              {text}
            </p>
          </div>
        )}
        <div className="flex shrink-0 gap-[9px]">
          {text && (
            <PrimaryButton tone="outline" icon="copy" onClick={copy} className="h-[52px] flex-1">
              {copied === "done" ? "복사했어요" : `${what} 복사하기`}
            </PrimaryButton>
          )}
          <PrimaryButton onClick={onClose} className="h-[52px] flex-1">
            닫기
          </PrimaryButton>
        </div>
        {text && (
          <p role="status" className={copied === "blocked" ? "text-caption break-keep text-ink-soft" : "sr-only"}>
            {copied === "done" && `${withObject(what)} 복사했어요.`}
            {copied === "blocked" && `자동으로 복사하지 못했어요. 골라 둔 ${withObject(what)} 직접 복사해 주세요.`}
          </p>
        )}
      </div>
    </Dialog>
  );
}
