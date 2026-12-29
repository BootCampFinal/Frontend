import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";
import { dayName, type Day } from "@/entities/plan-item";
import type { DropZone } from "../model/aim-at-plan";

type DaySectionProps = { day: Day; className: string; children: ReactNode };

/** 하루의 칸. 카드를 놓을 수 있다. */
export function DaySection({ day, className, children }: DaySectionProps) {
  const { setNodeRef } = useDroppable({ id: `day-${day}`, data: { dayNumber: day } satisfies DropZone });
  return (
    <section ref={setNodeRef} aria-label={dayName(day)} className={className}>
      {children}
    </section>
  );
}

/** 카드를 놓을 자리. 좁은 화면에서는 가운데, 넓은 화면에서는 든 카드에 가리지 않게 오른쪽에 글이 있다. */
export const Slot = ({ height, children }: { height: string; children: ReactNode }) => (
  <p
    className={`flex items-center justify-center rounded-xl border border-navy/28 bg-navy-soft text-label font-bold text-navy shadow-slot lg:justify-end lg:pr-5 ${height}`}
  >
    {children}
  </p>
);

/** 끄는 동안만 일정 아래에 보이는 날짜 미정 칸. 목록이 길어도 끝까지 내리지 않고 놓을 수 있다. */
export function UndecidedBar({ aimed }: { aimed: boolean }) {
  const { setNodeRef } = useDroppable({ id: "undecided-bar", data: { dayNumber: null, atBottom: true } satisfies DropZone });
  return (
    <div ref={setNodeRef} className="absolute inset-x-0 bottom-0 border-t border-line bg-white px-4 pt-4 pb-[18px]">
      {aimed ? (
        <Slot height="h-[54px]">여기에 놓으면 날짜 미정에 담겨요</Slot>
      ) : (
        <p className="flex h-[54px] items-center justify-center gap-2 rounded-xl border border-dashed border-ink-faint/50">
          <span className="size-3 shrink-0 rounded-md bg-undecided" />
          <span className="text-card font-bold">날짜 미정</span>
          <span className="text-label text-ink-soft">언제 갈지 못 정한 곳은 여기에</span>
        </p>
      )}
    </div>
  );
}
