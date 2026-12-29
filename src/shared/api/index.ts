import type { components } from "./schema";

export { ApiError, onAuthRequired, request, type FieldError } from "./client";
export { connectRoom, type RoomSignal } from "./room-socket";
/** Backend에서 자동 생성한 요청과 응답의 모양. */
export type Schemas = components["schemas"];
