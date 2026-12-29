import { fetchInvite, type Invite } from "@/entities/room";
import { ApiError, request } from "@/shared/api";

/** 만료된 링크를 새로 만든다. 쓸 수 있는 링크가 이미 있으면 서버가 만들지 않으므로 그 링크를 받아 온다 (F-INVITE-02). */
export async function renewInvite(roomId: number) {
  try {
    return await request<Invite>("POST", `/api/rooms/${roomId}/invite`);
  } catch (error) {
    if (error instanceof ApiError && error.code === "CONFLICT") return fetchInvite(roomId);
    throw error;
  }
}
