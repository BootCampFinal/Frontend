import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { RoomState } from "@/entities/room";
import { dayColor, dayText } from "@/shared/lib";

type Items = RoomState["planItems"];
type Props = { dates: string[]; items: Items; day: number; onPickDay: (day: number) => void };

/** 날짜 칸과 날짜 미정 칸. 기간을 정한 회의실에서는 날짜 미정 칸이 비어 있으면 숨긴다 (F-PLAN-05). */
export function DayList({ dates, items, day, onPickDay }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const firstShown = useRef(day);

  // 여행 중에 열면 오늘 일정부터 보인다. 화면을 그리기 전에 옮겨 튀지 않게 한다
  useLayoutEffect(() => {
    if (firstShown.current > 1) list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "start" });
  }, []);

  const undecided = items.filter(({ dayNumber }) => dayNumber === null);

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
          </h3>
          <DayBox items={undecided}>언제 갈지 못 정한 곳은 여기에</DayBox>
        </section>
      )}
      {dates.map((date, index) => {
        const number = index + 1;
        const chosen = number === day;
        return (
          <section
            key={number}
            aria-label={`${number}일차`}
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
                {number}일차 <span className="text-label font-normal text-ink-soft">{dayText(date)}</span>
              </button>
            </h3>
            <DayBox items={items.filter(({ dayNumber }) => dayNumber === number)}>아직 담은 곳이 없어요</DayBox>
          </section>
        );
      })}
    </div>
  );
}

const Dot = ({ color }: { color: string }) => (
  <span className="size-3 shrink-0 rounded-md" style={{ backgroundColor: color }} />
);

// 한계: 담은 곳은 몇 곳인지만 보인다. 9번 이슈에서 순서대로 보이는 목록으로 바꾼다.
function DayBox({ items, children }: { items: Items; children: ReactNode }) {
  return (
    <p className="flex h-[74px] items-center justify-center rounded-xl border border-dashed border-ink-faint/50 bg-white text-label text-ink-soft">
      {items.length > 0 ? `${items.length}곳을 담았어요` : children}
    </p>
  );
}
