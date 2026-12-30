import { request, type Schemas } from "@/shared/api";

/** 보낸 칸만 바뀐다. 시작일과 종료일은 늘 함께 보내고, 둘 다 null이면 기간을 없앤다 (API-09). */
export const editRoom = (roomId: number, changes: Schemas["EditRoomRequest"]) =>
  request<Schemas["RoomEditedView"]>("PATCH", `/api/rooms/${roomId}`, changes);
