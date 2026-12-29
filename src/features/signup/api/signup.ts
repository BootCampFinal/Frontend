import { request, type Schemas } from "@/shared/api";

export const signup = (values: Schemas["SignUpRequest"]) => request<Schemas["UserView"]>("POST", "/api/auth/signup", values);
