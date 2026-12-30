"use client";

import { useState } from "react";
import type { Tag } from "@/entities/place";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";
import { deleteTag } from "../api/save-tag";

type Props = {
  roomId: number;
  tag: Tag;
  /** 기타로 바뀔 후보지의 수 */
  count: number;
  /** 지웠다. 다른 사람이 먼저 지웠으면 버전이 없다. */
  onRemoved: (version?: number) => void;
  onChanged: () => void;
  onClose: () => void;
};

/** 만든 태그를 지울지 묻는 창. 되돌릴 수 없어서 늘 묻고, 저장된 뒤에 지운다. */
export function DeleteTagDialog({ roomId, tag, count, onRemoved, onChanged, onClose }: Props) {
  const [step, setStep] = useState<"asking" | "sending" | "failed">("asking");
  const sending = step === "sending";

  async function remove() {
    setStep("sending");
    try {
      onRemoved((await deleteTag(roomId, tag.id)).version);
    } catch (error) {
      if (error instanceof ApiError && error.code === "NOT_FOUND") onRemoved(); // 그사이 다른 사람이 먼저 지웠다
      else setStep("failed");
    }
    onChanged(); // 실패했을 때도 받는다. 권한이 바뀌었을 수 있다
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="delete-tag-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="delete-tag-title" title={`‘${tag.name}’ 태그를 지울까요?`} sheet locked={sending} onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <p className="text-body break-keep text-ink-soft">
          {count > 0 && (
            <>
              이 태그를 단 {count}곳은 ‘기타’로 바뀌어요.
              <br />
            </>
          )}
          지운 태그는 되돌릴 수 없어요.
        </p>
        {step === "failed" && <WarningBox title="태그를 지우지 못했어요" detail="태그는 그대로 있어요. 다시 눌러 주세요." />}
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onClose} className="h-[52px] flex-1">
            그대로 두기
          </PrimaryButton>
          <PrimaryButton disabled={sending} onClick={remove} className="h-[52px] flex-1 enabled:bg-danger">
            {sending ? "지우는 중…" : step === "failed" ? "다시 지우기" : "태그 지우기"}
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
