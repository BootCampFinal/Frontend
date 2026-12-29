import { request, type Schemas } from "@/shared/api";

/** 이름, 주소, 좌표, 태그는 서버가 공공 자료를 보고 채운다. */
export const addPlace = (roomId: number, publicPlaceId: number, folderId: number) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/places`, { type: "PUBLIC", publicPlaceId, folderId });
