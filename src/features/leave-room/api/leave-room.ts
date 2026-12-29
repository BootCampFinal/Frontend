import { request } from "@/shared/api";

export const leaveRoom = (roomId: number) => request<null>("DELETE", `/api/rooms/${roomId}/members/me`);
