"use client";

import { useEffect, useRef, useState } from "react";
import { checkPeriod, isTooLong, PeriodPicker } from "@/entities/room";
import { stayText, tripDates, type Period } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, WarningBox, type ToastContent } from "@/shared/ui";
import { editRoom } from "../api/edit-room";
import { leavingItems } from "../model/leaving-items";

type Props = {
  roomId: number;
  /** 지금 회의실의 기간 */
  saved: Period;
  /** 일정에 담은 것. 날짜 미정 칸으로 옮겨질 수를 센다. */
  items: { dayNumber: number | null }[];
  onToast: (toast?: ToastContent) => void;
  /** 저장했거나 저장하지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onSaved: () => void;
  onClose: () => void;
};

/** 여행 날짜를 바꾸는 창. 일정이 옮겨질 수 있어서 저절로 저장하지 않고 버튼을 눌러 저장한다 (F-ROOM-03). */
export function PeriodDialog({ roomId, saved, items, onToast, onChanged, onSaved, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Period>(); // 고르기 전에는 다른 사람이 바꾼 기간을 따라간다
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const period = picked ?? saved;
  const [before, after] = [tripDates(saved).length, tripDates(period).length];

  // 그냥 두면 닫기 버튼에 초점이 간다
  useEffect(() => box.current?.querySelector<HTMLElement>("[name=period]")?.focus(), []);

  const choosingEnd = period.startDate !== null && period.endDate === null;
  const tooLong = isTooLong(period);
  const same = period.startDate === saved.startDate && period.endDate === saved.endDate;
  const leaving = choosingEnd || tooLong ? "" : leavingItems(items, before, after);

  let label = "날짜 바꾸기";
  if (sending) label = "바꾸는 중…";
  else if (choosingEnd) label = "돌아오는 날을 골라 주세요";
  else if (failed) label = "다시 시도";
  else if (!same && !tooLong) label = after === 0 ? "날짜 없애기" : `${stayText(after)}로 ${before === 0 ? "정하기" : "바꾸기"}`;

  async function save() {
    setSending(true);
    setFailed(false);
    try {
      const { movedItemCount } = await editRoom(roomId, period);
      const done = after === 0 ? "여행 날짜를 없앴어요" : before === 0 ? "여행 날짜를 정했어요" : "여행 날짜를 바꿨어요";
      onToast({ text: movedItemCount > 0 ? `${done}. ${movedItemCount}곳은 날짜 미정 칸으로 옮겼어요` : done });
      onSaved();
    } catch {
      setSending(false);
      setFailed(true);
    }
    onChanged(); // 실패했을 때도 받는다. 그사이 권한이 바뀌었을 수 있다
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="period-title" sheet className="bg-white sm:w-[496px]">
      <DialogHeader
        id="period-title"
        title={before === 0 ? "여행 날짜 정하기" : "여행 날짜 바꾸기"}
        sheet
        locked={sending}
        onClose={onClose}
      />
      <div ref={box} className="min-h-0 overflow-y-auto px-4 pt-4 pb-1 sm:px-[31px]">
        <PeriodPicker
          boxed
          period={period}
          warning={tooLong ? checkPeriod(period) : undefined}
          onChange={(changed) => {
            if (sending) return;
            setPicked(changed);
            setFailed(false);
          }}
        />
      </div>
      <div className="flex shrink-0 flex-col gap-4 px-4 pt-3 pb-[38px] sm:px-[31px] sm:pb-[31px]">
        {leaving && (
          <WarningBox
            tone="apricot"
            title={`${leaving}은 날짜 미정 칸으로 옮겨요`}
            detail="지워지지 않아요. 나중에 다른 날로 옮길 수 있어요."
          />
        )}
        {failed && <WarningBox title="날짜를 바꾸지 못했어요" detail="날짜와 일정은 그대로예요. 다시 눌러 주세요." />}
        <div className="flex gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onClose} className="h-[50px] flex-1 max-sm:hidden">
            그만두기
          </PrimaryButton>
          <PrimaryButton disabled={sending || choosingEnd || tooLong || same} onClick={save} className="h-[52px] flex-1 sm:h-[50px]">
            {label}
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
