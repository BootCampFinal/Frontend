"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDndContext,
  useSensor,
  useSensors,
  type AutoScrollOptions,
  type CollisionDetection,
} from "@dnd-kit/core";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { PlaceCard, TagBadge, type Place, type Tag } from "@/entities/place";
import { daysText, PlanItemCard, type DragCard, type PlanItem, type Spot } from "@/entities/plan-item";
import { dayColor } from "@/shared/lib";
import { GripIcon } from "@/shared/ui";
import { aimAtPlan, aimOf, PLAN_SCROLL } from "@/widgets/day-plan";
import { aimAtFolder, folderAimOf } from "@/widgets/place-folders";

type Props = {
  places: Place[];
  tags: Tag[];
  planItems: PlanItem[];
  /** 후보지 카드를 일정에 놓았다. 담은 항목을 옮긴 것은 일정(DayPlan)이 저장한다. */
  onDropPlace: (placeId: number, spot: Spot) => void;
  /** 후보지 카드를 다른 폴더에 놓았다. */
  onDropFolder: (placeId: number, folderId: number) => void;
  children: ReactNode;
};

// 라이브러리가 영어로 읽어 주는 것을 끈다. 키보드로 옮길 때는 일정(DayPlan)이 읽어 준다
const silent = () => undefined;
const QUIET = {
  announcements: { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent },
  screenReaderInstructions: { draggable: "" },
};
const SLIGHTLY = { activationConstraint: { distance: 5 } }; // 이만큼은 움직여야 끄는 것이다. 누르기만 한 것과 가른다

const aimAtRoom: CollisionDetection = (args) => {
  const folder = aimAtFolder(args);
  return folder.length > 0 ? folder : aimAtPlan(args);
};
/** 후보지 목록을 내려서 폴더 줄이 보이지 않아도, 카드를 위로 끌면 목록이 올라간다. */
const ROOM_SCROLL: AutoScrollOptions = {
  ...PLAN_SCROLL,
  canScroll: (element) => element.hasAttribute("data-place-column") || PLAN_SCROLL.canScroll!(element),
};

/** 카드의 왼쪽 위에서 잰, 잡은 자리 */
type Grabbed = { x: number; y: number };

function grabbedAt(event: Event): Grabbed {
  const { clientX, clientY } = "touches" in event ? (event as TouchEvent).touches[0] : (event as MouseEvent);
  const card = (event.target as Element).closest("[data-place]")?.getBoundingClientRect();
  return { x: clientX - (card?.left ?? clientX), y: clientY - (card?.top ?? clientY) };
}

/** 후보지와 일정의 카드를 끌 수 있게 잇는다. 든 카드는 종이처럼 살짝 기울어져 따라온다. */
export function CardDrag({ places, tags, planItems, onDropPlace, onDropFolder, children }: Props) {
  const [held, setHeld] = useState<DragCard & { grabbed: Grabbed }>();
  const sensors = useSensors(useSensor(MouseSensor, SLIGHTLY), useSensor(TouchSensor, SLIGHTLY));
  const place = places.find(({ id }) => id === held?.placeId);
  const tag = tags.find(({ id }) => id === place?.tagId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={aimAtRoom}
      autoScroll={ROOM_SCROLL}
      accessibility={QUIET}
      onDragStart={({ active, activatorEvent }) => setHeld({ ...(active.data.current as DragCard), grabbed: grabbedAt(activatorEvent) })}
      onDragCancel={() => setHeld(undefined)}
      onDragEnd={(event) => {
        setHeld(undefined);
        if (!held || held.item) return;
        const aim = aimOf(event);
        const folderId = folderAimOf(event)?.folderId;
        if (aim) onDropPlace(held.placeId, { dayNumber: aim.dayNumber, beforeItemId: aim.beforeItemId });
        else if (folderId !== undefined) onDropFolder(held.placeId, folderId);
      }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {held && place && (
          <HeldCard name={place.name} grabbed={held.grabbed}>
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
          </HeldCard>
        )}
      </DragOverlay>
    </DndContext>
  );
}

const TILTED = "rotate-2 lg:scale-103 lg:rotate-3";

/** 든 카드. 폴더 줄 위에서는 폴더를 가리지 않게 이름만 남아 누르고 있는 곳의 아래에 붙는다. */
function HeldCard({ name, grabbed, children }: { name: string; grabbed: Grabbed; children: ReactNode }) {
  const isOverFolders = folderAimOf(useDndContext()) !== undefined;
  return (
    <div className="relative size-full cursor-grabbing">
      {isOverFolders ? (
        <div
          className={`absolute flex w-max max-w-60 items-center gap-[7px] rounded-xl border border-navy bg-white py-[9px] pr-3.5 pl-2.5 shadow-held ${TILTED}`}
          style={{ left: grabbed.x - 8, top: grabbed.y + 14 }}
        >
          <GripIcon />
          <p className="truncate text-body font-bold">{name}</p>
        </div>
      ) : (
        <div className={`${TILTED} transition-transform motion-reduce:transition-none starting:scale-100 starting:rotate-0`}>{children}</div>
      )}
    </div>
  );
}
