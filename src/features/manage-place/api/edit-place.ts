import { request, type Schemas } from "@/shared/api";

/** 보낸 칸만 바뀐다. 설명에 null을 보내면 비운다 (API-24). */
export const editPlace = (roomId: number, placeId: number, changes: Schemas["EditPlaceRequest"]) =>
  request<Schemas["PlaceEditedView"]>("PATCH", `/api/rooms/${roomId}/places/${placeId}`, changes);
