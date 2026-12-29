import { request, type Schemas } from "@/shared/api";
import type { Role } from "../model/roles";

/** 링크로 들어온 사람이 처음에 갖는 권한. */
export type LinkRole = Exclude<Role, "OWNER">;
export type Invite = Schemas["InviteView"] & { linkRole: LinkRole };

/** 만료됐으면 `code`가 없다. */
export const fetchInvite = (roomId: number) => request<Invite>("GET", `/api/rooms/${roomId}/invite`);
