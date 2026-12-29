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
