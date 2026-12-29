import { request, type Schemas } from "@/shared/api";

type Filled<T> = { [Key in keyof T]: NonNullable<T[Key]> };
/** 회의실 화면에 그리는 것 전부. */
export type RoomState = Filled<Schemas["RoomStateView"]>;

/** `since`를 붙이지 않아서 빈 칸 없이 전체가 온다 (08 API-11). */
export const fetchRoomState = (roomId: number) => request<RoomState>("GET", `/api/rooms/${roomId}/state`);
