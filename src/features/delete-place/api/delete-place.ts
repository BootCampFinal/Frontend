import { request, type Schemas } from "@/shared/api";

export const deletePlace = (roomId: number, placeId: number) =>
  request<Schemas["RemovedView"]>("DELETE", `/api/rooms/${roomId}/places/${placeId}`);
