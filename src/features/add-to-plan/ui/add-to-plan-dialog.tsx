"use client";

import { DayDialog, type Day, type PlanItem } from "@/entities/plan-item";
import { useAddToPlan } from "../model/use-add-to-plan";

type Props = {
  roomId: number;
  place: { id: number; name: string };
  dates: string[];
  items: PlanItem[];
  onClose: () => void;
  onAdded: (day: Day) => void;
  /** 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 후보지를 담을 날을 고르는 창. 고른 날의 맨 끝에 담는다. */
export function AddToPlanDialog({ roomId, place, dates, items, onClose, onAdded, onChanged }: Props) {
  const { step, add } = useAddToPlan(roomId, onChanged);

  return (
    <DayDialog
      title="어느 날에 담을까요?"
      detail={dates.length > 0 ? `${place.name} · 여러 날에 담아도 돼요` : place.name}
      dates={dates}
      items={items}
      action={() => "에 담기"}
      sending={step === "adding"}
      warning={
        step === "failed" ? { title: "날짜에 담지 못했어요", detail: "고른 날은 그대로 있어요. 다시 눌러 주세요." } : undefined
      }
      onPick={async (dayNumber) => {
        if ((await add(place.id, { dayNumber, beforeItemId: null })) !== undefined) onAdded(dayNumber);
      }}
      onClose={onClose}
    />
  );
}
