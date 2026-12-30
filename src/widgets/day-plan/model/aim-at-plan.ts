import type { AutoScrollOptions, Collision, CollisionDetection } from "@dnd-kit/core";
import type { Day, DragCard, Spot } from "@/entities/plan-item";

/** 놓을 수 있는 곳. `atBottom`이면 끄는 동안만 아래에 보이는 날짜 미정 칸이다. */
export type DropZone = { dayNumber: Day; atBottom?: boolean };
/** 지금 놓으면 들어갈 자리 */
export type Aim = Spot & { atBottom: boolean };

const holds = ({ left, right, top, bottom }: DOMRect, x: number, y: number) => x >= left && x <= right && y >= top && y <= bottom;

/**
 * 누르고 있는 곳에서 놓을 자리를 찾는다. 카드의 가운데보다 위면 그 카드 앞이다.
 * 놓을 자리가 끼어들면서 카드가 움직이므로 처음에 잰 자리를 쓰지 않고 그때마다 다시 잰다.
 */
export const aimAtPlan: CollisionDetection = ({ active, droppableContainers, pointerCoordinates }) => {
  if (!pointerCoordinates) return [];
  const { x, y } = pointerCoordinates;
  const zones = droppableContainers.flatMap(({ id, node, data }) =>
    node.current && data.current && "dayNumber" in data.current ? [{ id, node: node.current, rect: node.current.getBoundingClientRect(), ...(data.current as DropZone) }] : [],
  );
  const bottom = zones.find(({ atBottom, rect }) => atBottom && holds(rect, x, y));
  if (bottom) return [{ id: bottom.id, data: { dayNumber: null, beforeItemId: null, atBottom: true } satisfies Aim }];

  // 날과 날 사이에 있으면 가까운 날이다
  const away = ({ top, bottom }: DOMRect) => Math.max(top - y, y - bottom, 0);
  const [day] = zones.filter(({ atBottom }) => !atBottom).sort((a, b) => away(a.rect) - away(b.rect));
  const column = day?.node.closest("[data-plan-column]");
  if (!column || !holds(column.getBoundingClientRect(), x, y)) return [];
  const dragged = String((active.data.current as DragCard).item?.id);
  const before = [...day.node.querySelectorAll<HTMLElement>("[data-item]")].find((card) => {
    const { top, height } = card.getBoundingClientRect();
    return card.dataset.item !== dragged && top + height / 2 > y;
  });
  const beforeItemId = before ? Number(before.dataset.item) : null;
  return [{ id: day.id, data: { dayNumber: day.dayNumber, beforeItemId, atBottom: false } satisfies Aim }];
};

/** `aimAtPlan`이 찾은 자리. 일정 밖이면 없다. */
export const aimOf = ({ collisions }: { collisions: Collision[] | null }) => {
  const data = collisions?.[0]?.data;
  return data && "dayNumber" in data ? (data as Aim) : undefined;
};

/** 끄는 동안 일정만 저절로 위아래로 움직인다. */
export const PLAN_SCROLL: AutoScrollOptions = {
  layoutShiftCompensation: false,
  canScroll: (element) => element.hasAttribute("data-plan-column"),
};
