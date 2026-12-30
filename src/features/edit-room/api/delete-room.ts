import { request, type Schemas } from "@/shared/api";

/** 회의실과 딸린 것을 모두 지운다. 되돌릴 수 없다. 이름이 글자까지 같아야 지워진다 (API-10). */
export const deleteRoom = (roomId: number, body: Schemas["DeleteRoomRequest"]) =>
  request<null>("POST", `/api/rooms/${roomId}/delete`, body);
