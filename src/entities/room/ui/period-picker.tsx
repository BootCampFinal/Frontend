"use client";

import Image from "next/image";
import { useState } from "react";
import { countDays, dayText, isoDate, monthDays, spokenDate, stayText, today, tripText, type Period } from "@/shared/lib";
import { WarningBox, type Warning } from "@/shared/ui";
import { isTooLong } from "../model/check-room";

type Props = {
  period: Period;
  warning?: Warning;
  onChange: (period: Period) => void;
  /** 이미 정한 기간을 바꿀 때 켠다. 고른 날짜를 칸에 보이고 「아직 못 정했어요」는 달력 아래에 둔다. */
  boxed?: boolean;
};

/** 가는 날과 돌아오는 날을 달력에서 차례로 고른다. */
export function PeriodPicker({ period, warning, onChange, boxed }: Props) {
  const { startDate, endDate } = period;
  const [shown, setShown] = useState(() => (startDate ?? today()).slice(0, 7));
  const [movedEarlier, setMovedEarlier] = useState(false);
  const [year, month] = [Number(shown.slice(0, 4)), Number(shown.slice(5)) - 1];
  const { blanks, days } = monthDays(year, month);

  const turn = (by: number) => setShown(isoDate(year, month + by, 1).slice(0, 7));

  function pick(day: string) {
    // 두 날을 다 골랐으면 새로 시작한다. 너무 길 때는 돌아오는 날만 다시 고르게 한다
    const choosingEnd = startDate !== null && (endDate === null || isTooLong(period));
    setMovedEarlier(choosingEnd && day < startDate);
    onChange(choosingEnd && day >= startDate ? { startDate, endDate: day } : { startDate: day, endDate: null });
  }

  let status = "";
  if (startDate && endDate) status = stayText(countDays(startDate, endDate));
  else if (movedEarlier) status = "가는 날을 앞당겼어요";
  else if (startDate) status = "돌아오는 날을 골라 주세요";

  const clear = (
    <button
      type="button"
      onClick={() => {
        setMovedEarlier(false);
        onChange({ startDate: null, endDate: null });
      }}
      className="shrink-0 cursor-pointer self-start rounded text-label font-bold text-navy hover:underline focus-visible:outline-2 focus-visible:outline-navy"
    >
      아직 못 정했어요
    </button>
  );

  return (
    // 날짜가 잘못되면 만들기를 눌렀을 때 이리로 초점이 온다
    <fieldset name="period" aria-labelledby="period-label" tabIndex={-1} className="flex min-w-0 flex-col gap-2 outline-none">
      {boxed ? (
        // 좁은 화면에서는 자리가 모자라 읽어 주기만 한다
        <p
          id="period-label"
          aria-live="polite"
          className="mb-2 flex h-[50px] items-center gap-2 rounded-xl border-2 border-navy px-[15px] text-body max-sm:sr-only"
        >
          <Image src="/images/icons/calendar.svg" alt="" width={18} height={18} />
          <span className="sr-only">여행 날짜 </span>
          <span className="min-w-0 flex-1 truncate">
            {startDate && !endDate ? dayText(startDate) : tripText(period).split(" · ")[0]}
          </span>
          <span className="shrink-0 text-label font-bold text-navy">{status}</span>
        </p>
      ) : (
        <div className="flex items-center justify-between gap-2 text-label font-bold">
          <span id="period-label" aria-live="polite">
            여행 날짜{status && ` · ${status}`}
          </span>
          {clear}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <div className="flex h-9 items-center justify-between">
          <TurnButton icon="left" label="이전 달" onClick={() => turn(-1)} />
          <p aria-live="polite" className="text-card font-bold">
            {year}년 {month + 1}월
          </p>
          <TurnButton icon="right" label="다음 달" onClick={() => turn(1)} />
        </div>
        <div aria-hidden="true" className="grid h-[26px] grid-cols-7 place-items-center text-caption text-ink-faint">
          {[..."일월화수목금토"].map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        {/* 다섯 주인 달과 여섯 주인 달의 높이를 맞춰서 달을 넘겨도 아래가 움직이지 않는다 */}
        <div className="grid min-h-[260px] grid-cols-7 content-start gap-y-1 [--day:40px] sm:min-h-[236px] sm:[--day:36px] lg:min-h-[224px] lg:[--day:34px]">
          {days.map((day, index) => (
            <Day
              key={day}
              day={day}
              column={index === 0 ? blanks + 1 : undefined}
              isStart={day === startDate}
              isEnd={day === endDate}
              inside={startDate !== null && endDate !== null && startDate <= day && day <= endDate}
              onPick={() => pick(day)}
            />
          ))}
        </div>
      </div>
      {boxed && clear}
      {warning && <WarningBox {...warning} />}
    </fieldset>
  );
}

function TurnButton({ icon, label, onClick }: { icon: "left" | "right"; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 cursor-pointer items-center justify-center rounded-[9px] bg-tile hover:bg-line focus-visible:outline-2 focus-visible:outline-navy"
    >
      <Image src={`/images/icons/${icon}.svg`} alt="" width={17} height={17} />
    </button>
  );
}

type DayProps = {
  day: string;
  column?: number;
  isStart: boolean;
  isEnd: boolean;
  inside: boolean;
  onPick: () => void;
};

function Day({ day, column, isStart, isEnd, inside, onPick }: DayProps) {
  const picked = isStart || isEnd;
  let circle = "group-hover:bg-tile";
  if (inside) circle = "font-bold text-navy";
  if (picked) circle = "bg-navy font-bold text-white";

  return (
    <button
      type="button"
      aria-label={spokenDate(day)}
      aria-pressed={picked || inside}
      onClick={onPick}
      style={{ gridColumnStart: column }}
      className={`group flex h-(--day) cursor-pointer items-center justify-center text-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy ${
        inside && !(isStart && isEnd) ? "bg-navy-soft" : ""
      } ${isStart ? "rounded-l-full" : ""} ${isEnd ? "rounded-r-full" : ""}`}
    >
      <span className={`flex size-(--day) items-center justify-center rounded-full ${circle}`}>
        {Number(day.slice(8))}
      </span>
    </button>
  );
}
