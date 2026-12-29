"use client";

import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { PlaceCard, TagBadge, type Place, type Tag } from "@/entities/place";
import { daysText, PlanItemCard, type DragCard, type PlanItem, type Spot } from "@/entities/plan-item";
import { dayColor } from "@/shared/lib";
import { GripIcon } from "@/shared/ui";
import { aimAtPlan, aimOf, PLAN_SCROLL } from "@/widgets/day-plan";

type Props = {
  places: Place[];
  tags: Tag[];
  planItems: PlanItem[];
  /** 후보지 카드를 일정에 놓았다. 담은 항목을 옮긴 것은 일정(DayPlan)이 저장한다. */
  onDropPlace: (placeId: number, spot: Spot) => void;
  children: ReactNode;
};

// 라이브러리가 영어로 읽어 주는 것을 끈다. 키보드로 옮길 때는 일정(DayPlan)이 읽어 준다
const silent = () => undefined;
const QUIET = {
  announcements: { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent },
  screenReaderInstructions: { draggable: "" },
};
const SLIGHTLY = { activationConstraint: { distance: 5 } }; // 이만큼은 움직여야 끄는 것이다. 누르기만 한 것과 가른다

/** 후보지와 일정의 카드를 끌 수 있게 잇는다. 든 카드는 종이처럼 살짝 기울어져 따라온다. */
export function CardDrag({ places, tags, planItems, onDropPlace, children }: Props) {
  const [held, setHeld] = useState<DragCard>();
  const sensors = useSensors(useSensor(MouseSensor, SLIGHTLY), useSensor(TouchSensor, SLIGHTLY));
  const place = places.find(({ id }) => id === held?.placeId);
  const tag = tags.find(({ id }) => id === place?.tagId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={aimAtPlan}
      autoScroll={PLAN_SCROLL}
      accessibility={QUIET}
      onDragStart={({ active }) => setHeld(active.data.current as DragCard)}
      onDragCancel={() => setHeld(undefined)}
      onDragEnd={(event) => {
        setHeld(undefined);
        const aim = aimOf(event);
        if (held && !held.item && aim) onDropPlace(held.placeId, { dayNumber: aim.dayNumber, beforeItemId: aim.beforeItemId });
      }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {held && place && (
          <div className="rotate-2 cursor-grabbing transition-transform motion-reduce:transition-none lg:scale-103 lg:rotate-3 starting:scale-100 starting:rotate-0">
            {held.item ? (
              <PlanItemCard
                order={held.order ?? 1}
                color={held.item.dayNumber === null ? "var(--color-undecided)" : dayColor(held.item.dayNumber)}
                name={place.name}
                time={held.item.startTime}
                memo={held.item.memo}
                look="held"
                grip={<GripIcon navy />}
                menu={<Image src="/images/icons/dots.svg" alt="" width={18} height={18} />}
              >
                {tag && <TagBadge tag={tag} />}
              </PlanItemCard>
            ) : (
              <PlaceCard place={place} tag={tag} days={daysText(planItems, place.id)} look="held" grip={<GripIcon />} />
            )}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
