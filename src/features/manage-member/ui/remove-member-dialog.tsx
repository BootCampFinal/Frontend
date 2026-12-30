"use client";

import { useState } from "react";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";
import { removeMember } from "../api/remove-member";

type Props = {
  roomId: number;
  member: { id: number; nickname: string };
  /** 내보냈다. `savedAt`은 저장된 버전이고, 그사이 스스로 나갔으면 없다. */
  onRemoved: (savedAt?: number) => void;
  onStay: () => void;
  onClose: () => void;
};

/** 일행을 내보낼지 한 번 더 묻는 창 (F-MEMBER-03). */
export function RemoveMemberDialog({ roomId, member, onRemoved, onStay, onClose }: Props) {
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setSending(true);
    setFailed(false);
    try {
      const { version } = await removeMember(roomId, member.id);
      onRemoved(version);
    } catch (error) {
      if (error instanceof ApiError && error.code === "NOT_FOUND") return onRemoved();
      setSending(false);
      setFailed(true);
    }
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="remove-title" sheet className="bg-white sm:w-[480px]">
      <DialogHeader id="remove-title" title={`${member.nickname} 님을 내보낼까요?`} sheet locked={sending} onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <p className="text-body break-keep text-ink-soft">
          내보내면 바로 회의실을 볼 수 없고, 초대 링크도 새로 바뀌어요.{" "}
          <span className="sm:hidden">{member.nickname} 님이 </span>담은 일정과 닉네임은 남아요.
        </p>
        {failed && <WarningBox title="내보내지 못했어요" detail="인터넷 연결을 확인하고 다시 눌러 주세요." />}
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onStay} className="h-[52px] flex-1">
            그대로 있기
          </PrimaryButton>
          <PrimaryButton disabled={sending} onClick={remove} className="h-[52px] flex-1 enabled:bg-danger">
            {sending ? "내보내는 중…" : "내보내기"}
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
