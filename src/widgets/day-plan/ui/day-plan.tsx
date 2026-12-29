"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Place, Tag } from "@/entities/place";
import { DayDialog, dayName, itemsOn, type Day, type PlanItem, type Spot } from "@/entities/plan-item";
import { useMovePlanItem } from "@/features/move-plan-item";
import { dayColor, dayText } from "@/shared/lib";
import type { ToastContent } from "@/shared/ui";
import { DayItems } from "./day-items";

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  dates: string[];
  items: PlanItem[];
  places: Place[];
  tags: Tag[];
  day: number;
  editable: boolean;
  onPickDay: (day: number) => void;
  onToast: (toast?: ToastContent) => void;
  /** 순서를 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 날짜 칸과 날짜 미정 칸. 기간을 정한 회의실에서는 날짜 미정 칸이 비어 있으면 숨긴다 (F-PLAN-05). */
export function DayPlan({ roomId, version, dates, items: saved, places, tags, day, editable, onPickDay, onToast, onChanged }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const firstShown = useRef(day);
  const [leaving, setLeaving] = useState<number>(); // 다른 날로 옮기려고 고른 항목
  const { items, move } = useMovePlanItem({ roomId, items: saved, version, onChanged });

  // 여행 중에 열면 오늘 일정부터 보인다. 화면을 그리기 전에 옮겨 튀지 않게 한다
  useLayoutEffect(() => {
    if (firstShown.current > 1) list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "start" });
  }, []);

  /** `done`은 저장한 뒤에 띄울 알림이다. */
  async function save(itemId: number, spot: Spot, done?: string) {
    onToast(undefined);
    const result = await move(itemId, spot);
    if (result === "saved" && done) onToast({ text: done });
    if (result === "failed") {
      onToast({ text: "저장하지 못해서 순서를 제자리로 돌렸어요", onRetry: () => save(itemId, spot, done) });
    }
  }

  /** 옮긴 카드가 어디로 갔는지 보이게 하고, 이어서 또 옮길 수 있게 초점도 데려간다. */
  function saveAndFollow(...moved: Parameters<typeof save>) {
    flushSync(() => {
      setLeaving(undefined);
      save(...moved);
    });
    list.current?.querySelector<HTMLElement>(`[data-item="${moved[0]}"] button`)?.focus();
  }

  const nameOf = (item: PlanItem) => places.find(({ id }) => id === item.placeId)?.name ?? "";
  const undecided = itemsOn(items, null);
  const left = editable && items.find(({ id }) => id === leaving); // 그사이 지워지면 창도 닫힌다

  const shared = {
    places,
    tags,
    editable,
    onLeave: dates.length > 0 ? setLeaving : undefined,
  };

  return (
    <div ref={list} className="flex flex-col gap-3.5">
      {dates.length === 0 && (
        <p className="rounded-[13px] bg-navy-soft p-[15px] text-label font-bold text-navy">
          여행 날짜를 정하면 날짜 칸이 생겨요
        </p>
      )}
      {(dates.length === 0 || undecided.length > 0) && (
        <section aria-label="날짜 미정" className="flex flex-col gap-1.5">
          <h3 className="flex h-[34px] items-center gap-2 text-card font-bold">
            <Dot color="var(--color-undecided)" />
            날짜 미정
            {undecided.length > 0 && (
              <span className="text-label font-normal text-ink-soft">
                {dates.length > 0 ? `${undecided.length}곳 남았어요` : "날짜를 정하면 옮겨 주세요"}
              </span>
            )}
          </h3>
          {undecided.length === 0 ? (
            <EmptyBox>언제 갈지 못 정한 곳은 여기에</EmptyBox>
          ) : (
            <DayItems
              {...shared}
              day={null}
              items={undecided}
              onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: null, beforeItemId })}
            />
          )}
        </section>
      )}
      {dates.map((date, index) => {
        const number = index + 1;
        const chosen = number === day;
        const here = itemsOn(items, number);
        return (
          <section
            key={number}
            aria-label={dayName(number)}
            className={`-mx-2 -mt-1.5 -mb-2 flex flex-col gap-1.5 rounded-[14px] px-2 pt-1.5 pb-2 ${chosen ? "bg-navy-soft" : ""}`}
          >
            <h3>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => onPickDay(number)}
                className="flex h-[34px] w-full cursor-pointer scroll-mt-4 items-center gap-2 rounded-lg text-card font-bold focus-visible:outline-2 focus-visible:outline-navy"
              >
                <Dot color={dayColor(number)} />
                {dayName(number)} <span className="text-label font-normal text-ink-soft">{dayText(date)}</span>
              </button>
            </h3>
            {here.length === 0 ? (
              <EmptyBox>아직 담은 곳이 없어요</EmptyBox>
            ) : (
              <DayItems
                {...shared}
                day={number}
                items={here}
                onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: number, beforeItemId })}
              />
            )}
          </section>
        );
      })}

      {left && (
        <DayDialog
          title="어느 날로 옮길까요?"
          detail={nameOf(left)}
          dates={dates}
          items={items}
          without={left.dayNumber}
          action={(day) => `${to(day)} 옮기기`}
          onPick={(day) =>
            saveAndFollow(left.id, { dayNumber: day, beforeItemId: null }, `${nameOf(left)} · ${dayName(day)}${to(day)} 옮겼어요`)
          }
          onClose={() => setLeaving(undefined)}
        />
      )}
    </div>
  );
}

/** 「2일차로」, 「날짜 미정으로」 */
const to = (day: Day) => (day === null ? "으로" : "로");

const Dot = ({ color }: { color: string }) => (
  <span className="size-3 shrink-0 rounded-md" style={{ backgroundColor: color }} />
);

const EmptyBox = ({ children }: { children: ReactNode }) => (
  <p className="flex h-[74px] items-center justify-center rounded-xl border border-dashed border-ink-faint/50 bg-white text-label text-ink-soft">
    {children}
  </p>
);
