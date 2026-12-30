import { request, type Schemas } from "@/shared/api";

export type FoundPlace = Schemas["SearchedPlaceView"];
/** 보고 있는 지도의 범위 */
export type Area = { south: number; west: number; north: number; east: number };
/** 현재 위치 */
export type Spot = { latitude: number; longitude: number };

/** 한 번에 15개씩 온다. page는 1부터다. 범위와 현재 위치는 없으면 보내지 않는다. */
export function searchPlaces(roomId: number, q: string, page: number, area?: Area, spot?: Spot | null) {
  const params = new URLSearchParams({ q, page: `${page}` });
  Object.entries({ ...area, ...spot }).forEach(([name, value]) => params.set(name, `${value}`));
  return request<Schemas["PlaceSearchView"]>("GET", `/api/rooms/${roomId}/place-search?${params}`);
}
