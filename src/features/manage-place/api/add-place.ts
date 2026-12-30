import { request, type Schemas } from "@/shared/api";

/** 이름, 주소, 좌표, 태그는 서버가 공공 자료를 보고 채운다. */
export const addPlace = (roomId: number, publicPlaceId: number, folderId: number) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/places`, { type: "PUBLIC", publicPlaceId, folderId });

export type Pin = {
  name: string;
  latitude: number;
  longitude: number;
  description: string | null;
  /** 없으면 서버가 기타를 단다. */
  tagId?: number;
};

/** 지도에 직접 찍은 곳. 폴더를 보내지 않아 기본 폴더에 담긴다. */
export const addPin = (roomId: number, pin: Pin) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/places`, { type: "PIN", ...pin });
