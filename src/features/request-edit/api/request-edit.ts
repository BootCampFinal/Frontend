import { request, type Schemas } from "@/shared/api";

export const requestEdit = (roomId: number) =>
  request<Schemas["EditRequestChangedView"]>("POST", `/api/rooms/${roomId}/edit-requests`);
