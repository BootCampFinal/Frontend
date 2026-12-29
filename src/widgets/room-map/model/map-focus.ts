import type { PinSource } from "./room-pins";

export type Point = { latitude: number; longitude: number };

/** 제주도. 지도 가장자리의 여백까지 더해 섬이 다 보이도록 양 끝보다 조금 안쪽으로 잡았다. */
export const JEJU: Point[] = [
  { latitude: 33.19, longitude: 126.2 },
  { latitude: 33.57, longitude: 126.92 },
];

type Focus = Pick<PinSource, "places" | "planItems"> & { day: number; found: Point[] };

/** 지도에 다 보여야 하는 곳들. 검색 결과, 고른 날, 담은 곳 전체 순서로 찾고 하나도 없으면 제주도다 (F-MAP-01). */
export function focusPoints({ places, planItems, day, found }: Focus): Point[] {
  const ofDay = new Set(planItems.filter(({ dayNumber }) => dayNumber === day).map(({ placeId }) => placeId));
  return [found, places.filter(({ id }) => ofDay.has(id)), places, JEJU].find((points) => points.length > 0)!;
}
