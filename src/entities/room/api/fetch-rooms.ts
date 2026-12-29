import { request, type Schemas } from "@/shared/api";

export type Role = "OWNER" | "EDITOR" | "VIEWER"; // 08 0.4. API 문서에는 그냥 글자로 나온다
export type RoomSummary = Schemas["MyRoomView"] & { myRole: Role };

/** 최근에 바뀐 순서로 온다. */
export const fetchRooms = async () => (await request<{ items: RoomSummary[] }>("GET", "/api/rooms")).items;
