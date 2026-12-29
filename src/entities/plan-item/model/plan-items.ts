import type { Schemas } from "@/shared/api";

/** 날짜에 담은 것 하나. 같은 후보지를 여러 번 담으면 항목도 여러 개다. */
export type PlanItem = Schemas["StatePlanItem"];
/** 몇 일차인지. null은 날짜 미정 칸이다. */
export type Day = PlanItem["dayNumber"];
/** 놓을 자리. `beforeItemId` 앞에 놓고, null이면 그날의 맨 끝에 놓는다 (API-31, API-33). */
export type Spot = { dayNumber: Day; beforeItemId: number | null };

export const dayName = (day: Day) => (day === null ? "날짜 미정" : `${day}일차`);

/** 그날에 담은 것을 순서대로. */
export const itemsOn = (items: PlanItem[], day: Day) =>
  items.filter(({ dayNumber }) => dayNumber === day).sort((a, b) => a.position - b.position);

/** 후보지 카드의 배지. 「1일차, 3일차」, 담지 않았으면 빈 글자다. */
export function daysText(items: PlanItem[], placeId: number) {
  const days = new Set(items.filter((item) => item.placeId === placeId).map(({ dayNumber }) => dayNumber));
  return [...days].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)).map(dayName).join(", ");
}

/** 서버가 할 것과 똑같이 옮겨 본다 (T-39, T-67, T-68). */
export function moveItem(items: PlanItem[], itemId: number, { dayNumber, beforeItemId }: Spot) {
  const item = items.find(({ id }) => id === itemId);
  if (!item || beforeItemId === itemId) return items;
  const day = itemsOn(items, dayNumber).filter(({ id }) => id !== itemId);
  const index = day.findIndex(({ id }) => id === beforeItemId);
  day.splice(index < 0 ? day.length : index, 0, { ...item, dayNumber });
  const moved = new Map(day.map((each, position) => [each.id, { ...each, position }]));
  return items.map((each) => moved.get(each.id) ?? each);
}

/** 옮기면 날이나 순서가 달라지는지. 제자리에 놓은 것은 저장하지 않는다. */
export function isMoved(items: PlanItem[], itemId: number, spot: Spot) {
  const item = items.find(({ id }) => id === itemId);
  if (!item) return false;
  const orderIn = (list: PlanItem[]) => itemsOn(list, spot.dayNumber).findIndex(({ id }) => id === itemId);
  return item.dayNumber !== spot.dayNumber || orderIn(items) !== orderIn(moveItem(items, itemId, spot));
}

/**
 * 정말로 놓일 자리. 골라 보는 중에는 `visible`만 보고 자리를 재서 숨은 항목을 건너뛴다.
 * 보이는 순서가 그대로면 제자리에 둔다.
 */
export function landing(items: PlanItem[], visible: PlanItem[], itemId: number, { dayNumber, beforeItemId }: Spot): Spot {
  const day = itemsOn(items, dayNumber);
  const index = day.findIndex(({ id }) => id === itemId);
  if (index < 0 || isMoved(visible, itemId, { dayNumber, beforeItemId })) return { dayNumber, beforeItemId };
  return { dayNumber, beforeItemId: day[index + 1]?.id ?? null };
}

/** 키보드로 한 칸 위(-1)나 아래(1)로 옮길 자리. 그날의 끝이면 `days`에서 옆 날로 넘어가고, 갈 곳이 없으면 없다. */
export function nextSpot(items: PlanItem[], days: Day[], itemId: number, step: -1 | 1): Spot | undefined {
  const item = items.find(({ id }) => id === itemId);
  if (!item) return;
  const { dayNumber } = item;
  const day = itemsOn(items, dayNumber);
  const index = day.findIndex(({ id }) => id === itemId);
  if (step === -1 && index > 0) return { dayNumber, beforeItemId: day[index - 1].id };
  if (step === 1 && index < day.length - 1) return { dayNumber, beforeItemId: day[index + 2]?.id ?? null };
  const next = days[days.indexOf(dayNumber) + step];
  if (next === undefined) return;
  return { dayNumber: next, beforeItemId: step === 1 ? (itemsOn(items, next)[0]?.id ?? null) : null };
}
