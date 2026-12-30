import { request, type Schemas } from "@/shared/api";

export const removePlanItem = (roomId: number, itemId: number) =>
  request<Schemas["RemovedView"]>("DELETE", `/api/rooms/${roomId}/plan-items/${itemId}`);
