"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { dayColor, dayText } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, WarningBox, type Warning } from "@/shared/ui";
import { dayName, itemsOn, type Day, type PlanItem } from "../model/plan-items";

type Props = {
  title: string;
  /** 제목 아래의 작은 글 */
  detail: string;
  dates: string[];
  items: PlanItem[];
  /** 지금 들어 있어서 보여 주지 않을 날 */
  without?: Day;
  /** 버튼에서 날 이름 뒤에 붙는 말. 「에 담기」 */
  action: (day: Day) => string;
  sending?: boolean;
  warning?: Warning;
  onPick: (day: Day) => void;
  onClose: () => void;
};

/** 날을 하나 고르는 창. 열려 있는 동안에만 그린다. */
export function DayDialog({ title, detail, dates, items, without, action, sending, warning, onPick, onClose }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Day>();
  const days = [...dates.map((_, index) => index + 1), null].filter((day) => day !== without);
  // 다른 사람이 기간을 줄여 고른 날이 없어지면 맨 위의 날을 고른다
  const chosen = picked !== undefined && days.includes(picked) ? picked : days[0];

  useEffect(() => list.current?.querySelector<HTMLInputElement>(":checked")?.focus(), []); // 그냥 두면 닫기 버튼에 초점이 간다

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="day-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="day-title" title={title} sheet locked={sending} onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 px-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px]">
        <p className="mt-1 shrink-0 text-label break-words text-ink-soft">{detail}</p>
        <div
          ref={list}
          role="radiogroup"
          aria-labelledby="day-title"
          className="flex min-h-0 flex-col gap-2 overflow-y-auto max-sm:max-h-[50dvh]"
        >
          {days.map((day) => (
            <label
              key={day}
              className="flex h-[58px] shrink-0 cursor-pointer items-center gap-[11px] rounded-xl border border-line px-[15px] outline-navy has-checked:border-[1.5px] has-checked:border-navy has-checked:bg-navy-soft has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
            >
              <input
                type="radio"
                name="day"
                checked={day === chosen}
                disabled={sending}
                onChange={() => setPicked(day)}
                className="sr-only"
              />
              <span
                className="size-3 shrink-0 rounded-md"
                style={{ backgroundColor: day === null ? "var(--color-undecided)" : dayColor(day) }}
              />
              <span className="shrink-0 text-body font-bold">{dayName(day)}</span>
              <span className="min-w-0 flex-1 truncate text-label text-ink-soft">
                {day === null ? "나중에 정하기" : dayText(dates[day - 1])}
              </span>
              <span className="shrink-0 text-caption text-ink-soft">{itemsOn(items, day).length}곳</span>
              {day === chosen && <Image src="/images/icons/check-navy.svg" alt="" width={18} height={18} />}
            </label>
          ))}
        </div>
        {warning && <WarningBox {...warning} />}
        <PrimaryButton disabled={sending} onClick={() => onPick(chosen)} className="h-[52px] w-full">
          {dayName(chosen)}
          {action(chosen)}
        </PrimaryButton>
      </div>
    </Dialog>
  );
}
