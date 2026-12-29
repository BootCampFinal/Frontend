import { request, type Schemas } from "@/shared/api";

export type FoundPlace = Schemas["SearchedPlaceView"];

/** 한 번에 15개씩 온다. page는 1부터다. */
export const searchPlaces = (roomId: number, q: string, page: number) =>
  request<Schemas["PlaceSearchView"]>("GET", `/api/rooms/${roomId}/place-search?${new URLSearchParams({ q, page: `${page}` })}`);
