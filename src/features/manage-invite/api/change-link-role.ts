import type { LinkRole } from "@/entities/room";
import { request, type Schemas } from "@/shared/api";

export const changeLinkRole = (roomId: number, role: LinkRole) =>
  request<Schemas["LinkRoleChangedView"]>("PATCH", `/api/rooms/${roomId}/link-role`, { role });
