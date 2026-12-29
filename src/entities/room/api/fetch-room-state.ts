import { request, type Schemas } from "@/shared/api";

/** 회의실의 지금 상태 (08 API-11). `since`가 최신이면 `changed`가 false이고 내용 칸이 비어서 온다. */
export const fetchRoomState = (roomId: number, since?: number) =>
  request<Schemas["RoomStateView"]>("GET", `/api/rooms/${roomId}/state${since === undefined ? "" : `?since=${since}`}`);
