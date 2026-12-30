import type { LinkRole } from "@/entities/room";
import { request, type Schemas } from "@/shared/api";

export const changeRole = (roomId: number, memberId: number, role: LinkRole) =>
  request<Schemas["MemberRoleChangedView"]>("PATCH", `/api/rooms/${roomId}/members/${memberId}`, { role });

/** 편집 권한 요청을 허용하거나 거절한다. */
export const decideRequest = (roomId: number, requestId: number, approve: boolean) =>
  request<Schemas["EditRequestChangedView"]>("PATCH", `/api/rooms/${roomId}/edit-requests/${requestId}`, { approve });
