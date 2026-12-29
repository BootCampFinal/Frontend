"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";
import { leaveRoom } from "../api/leave-room";

/** 회의실에서 나갈지 한 번 더 묻는 창. 나가면 내 회의실 목록으로 간다 (F-MEMBER-04). */
export function LeaveRoomDialog({ roomId, onStay }: { roomId: number; onStay: () => void }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    setSending(true);
    setFailed(false);
    try {
      await leaveRoom(roomId);
    } catch (error) {
      // 그사이 방장이 내보냈거나 회의실을 지웠으면 이미 나간 것이다
      if (!(error instanceof ApiError && error.code === "NOT_FOUND")) {
        setSending(false);
        setFailed(true);
        return;
      }
    }
    router.replace("/rooms");
  }

  return (
    <Dialog onClose={onStay} locked={sending} labelledBy="leave-room-title" sheet className="bg-white sm:w-[480px]">
      <DialogHeader id="leave-room-title" title="이 회의실에서 나갈까요?" sheet locked={sending} onClose={onStay} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <p className="text-body break-keep text-ink-soft">
          내 회의실 목록에서 사라져요. 내가 담은 일정과 닉네임은 남고, 다시 들어오려면 초대 링크가 필요해요.
        </p>
        {failed && <WarningBox title="나가지 못했어요" detail="인터넷 연결을 확인하고 다시 눌러 주세요." />}
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onStay} className="h-[52px] flex-1">
            그대로 있기
          </PrimaryButton>
          <PrimaryButton disabled={sending} onClick={leave} className="h-[52px] flex-1 enabled:bg-danger">
            {sending ? "나가는 중…" : "나가기"}
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
