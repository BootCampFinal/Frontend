import { dayName, type Day, type PlanItem } from "./plan-items";

/** 지도와 목록에 함께 쓰는 조건 (F-MAP-02). day가 null이면 날짜에 담지 않은 후보지만 본다. */
export type PlanFilter = { day: "all" | Day; tagId?: number };

export const SHOW_ALL: PlanFilter = { day: "all" };

/** 날짜와 태그를 함께 고르면 둘 다 맞는 곳만 보인다. */
export function isShown(filter: PlanFilter, place: { id: number; tagId: number }, items: Pick<PlanItem, "placeId" | "dayNumber">[]) {
  if (filter.tagId !== undefined && filter.tagId !== place.tagId) return false;
  if (filter.day === "all") return true;
  const days = items.flatMap(({ placeId, dayNumber }) => (placeId === place.id && dayNumber !== null ? [dayNumber] : []));
  return filter.day === null ? days.length === 0 : days.includes(filter.day);
}

/** 일부만 보일 때 목록에 적는 글. 「‘2일차’, ‘카페’만 보고 있어요.」 다 보이면 없다. */
export function filterText(day: PlanFilter["day"], tag?: string) {
  const picked = [day === "all" ? "" : `‘${day === null ? "후보지" : dayName(day)}’`, tag ? `‘${tag}’` : ""].filter(Boolean);
  return picked.length > 0 ? `${picked.join(", ")}만 보고 있어요.` : undefined;
}
