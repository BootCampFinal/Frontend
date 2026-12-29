import type { Role } from "../api/fetch-rooms";

const ROLES: Record<Role, string> = { OWNER: "방장", EDITOR: "편집자", VIEWER: "뷰어" };

export const roleName = (role: string) => ROLES[role as Role];
