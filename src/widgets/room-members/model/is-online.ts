import type { RoomState } from "@/entities/room";

/** 지금 회의실을 보고 있는지. 연결이 끊겨 서버가 나를 빼도 나는 보고 있다. */
export const isOnline = (id: number, { myMemberId, onlineMemberIds }: Pick<RoomState, "myMemberId" | "onlineMemberIds">) =>
  id === myMemberId || onlineMemberIds.includes(id);
