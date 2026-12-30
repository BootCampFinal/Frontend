import Image from "next/image";
import type { ReactNode } from "react";
import type { Tag } from "@/entities/place";
import { tagIcon } from "@/entities/place";
import { dayName, type PlanFilter } from "@/entities/plan-item";
import { dayColor } from "@/shared/lib";
import { NO_DAY_COLOR } from "../model/room-pins";

type Props = {
  dayCount: number;
  /** 담은 곳에 쓰인 태그 */
  tags: Tag[];
  filter: PlanFilter;
  onFilter: (filter: PlanFilter) => void;
  /** 핀을 찍는 동안 태그 줄 대신 보이는 안내. 좁은 화면에서는 날짜 줄도 가린다. */
  guide?: ReactNode;
  /** 줄들 아래에 붙는 버튼 */
  children?: ReactNode;
};

/** 지도 위의 날짜 줄과 태그 줄. 태그는 한 번 더 누르면 풀린다. */
export function MapFilters({ dayCount, tags, filter, onFilter, guide, children }: Props) {
  const days: { day: PlanFilter["day"]; name: string; color?: string }[] = [
    { day: "all", name: "전체" },
    ...Array.from({ length: dayCount }, (_, index) => ({ day: index + 1, name: dayName(index + 1), color: dayColor(index + 1) })),
    { day: null, name: "후보지", color: NO_DAY_COLOR },
  ];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-start">
      {dayCount > 0 && (
        <div role="group" aria-label="날짜로 골라 보기" className={`${row} pt-3.5 lg:pt-[18px] ${guide ? "max-lg:hidden" : ""}`}>
          {days.map(({ day, name, color }) => (
            <button
              key={name}
              type="button"
              aria-pressed={filter.day === day}
              onClick={() => onFilter({ ...filter, day })}
              className={`${chip(filter.day === day)} gap-[7px] px-3.5 text-label lg:h-[38px]`}
            >
              {color && <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />}
              {name}
            </button>
          ))}
        </div>
      )}
      {guide}
      {!guide && tags.length > 0 && (
        <div role="group" aria-label="태그로 골라 보기" className={`${row} ${dayCount > 0 ? "pt-2 lg:pt-3.5" : "pt-3.5 lg:pt-[18px]"}`}>
          {tags.map((tag) => {
            const chosen = tag.id === filter.tagId;
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={chosen}
                onClick={() => onFilter({ ...filter, tagId: chosen ? undefined : tag.id })}
                className={`${chip(chosen)} gap-[5px] px-[13px] text-caption lg:h-9`}
              >
                <Image src={tagIcon(tag)} alt="" width={15} height={15} className={chosen ? "brightness-0 invert" : ""} />
                {tag.name}
              </button>
            );
          })}
        </div>
      )}
      {children}
    </div>
  );
}

// 좁은 화면에서는 옆으로 민다. 아래 여백은 그림자가 잘리지 않게 한다
const row =
  "pointer-events-auto -mb-3 flex max-w-full gap-[7px] overflow-x-auto px-4 pb-3 [scrollbar-width:none] lg:flex-wrap lg:gap-2 lg:px-5";

const chip = (chosen: boolean) =>
  `flex h-10 shrink-0 cursor-pointer items-center rounded-full font-bold whitespace-nowrap shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${chosen ? "bg-navy text-white" : "bg-white hover:bg-tile"}`;
