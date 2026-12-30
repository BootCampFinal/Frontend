import { request, type Schemas } from "@/shared/api";

export const removeMember = (roomId: number, memberId: number) =>
  request<Schemas["MemberRemovedView"]>("DELETE", `/api/rooms/${roomId}/members/${memberId}`);
