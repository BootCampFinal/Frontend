"use client";

import { Dialog, DialogHeader, PrimaryButton } from "@/shared/ui";

type Props = {
  name: string;
  /** 함께 지워질 후보지의 수 */
  count: number;
  onClose: () => void;
  onDelete: () => void;
};

/** 후보지가 든 폴더를 지울지 묻는 창 (F-FOLDER-03). 빈 폴더는 묻지 않고 지운다. */
export function DeleteFolderDialog({ name, count, onClose, onDelete }: Props) {
  return (
    <Dialog onClose={onClose} labelledBy="delete-folder-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="delete-folder-title" title={`‘${name}’ 폴더를 지울까요?`} sheet onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <p className="text-body break-keep text-ink-soft">
          폴더와 후보지 {count}곳이 함께 지워져요.
          <br />
          일정에 담은 곳은 일정에서도 빠져요.
        </p>
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" onClick={onClose} className="h-[52px] flex-1">
            그대로 두기
          </PrimaryButton>
          <PrimaryButton onClick={onDelete} className="h-[52px] flex-1 enabled:bg-danger">
            폴더 지우기
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
