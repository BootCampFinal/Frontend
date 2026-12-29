import { request, type Schemas } from "@/shared/api";

export type Me = Schemas["UserView"];

export const fetchMe = () => request<Me>("GET", "/api/me");
