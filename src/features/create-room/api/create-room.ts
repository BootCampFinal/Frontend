import { request, type Schemas } from "@/shared/api";

export const createRoom = (room: Schemas["CreateRoomRequest"]) =>
  request<Schemas["RoomCreatedView"]>("POST", "/api/rooms", room);
