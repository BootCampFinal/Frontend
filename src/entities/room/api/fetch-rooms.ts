import { request, type Schemas } from "@/shared/api";
import type { Role } from "../model/roles";

export type RoomSummary = Schemas["MyRoomView"] & { myRole: Role };

/** 최근에 바뀐 순서로 온다. */
export const fetchRooms = async () => (await request<{ items: RoomSummary[] }>("GET", "/api/rooms")).items;
