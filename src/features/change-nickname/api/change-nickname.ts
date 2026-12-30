import type { Me } from "@/entities/user";
import { request } from "@/shared/api";

export const changeNickname = (nickname: string) => request<Me>("PATCH", "/api/me", { nickname });
