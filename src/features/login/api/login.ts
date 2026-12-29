import { request, type Schemas } from "@/shared/api";

export const login = (values: Schemas["LoginRequest"]) => request<Schemas["UserView"]>("POST", "/api/auth/login", values);
