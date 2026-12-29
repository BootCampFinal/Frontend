import { request } from "@/shared/api";

export const logout = () => request<null>("POST", "/api/auth/logout");
