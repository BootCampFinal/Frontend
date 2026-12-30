import { request, type Schemas } from "@/shared/api";

/** 보낸 칸만 바뀐다. null을 보내면 그 칸을 비운다 (API-32). */
export const editPlanItem = (roomId: number, itemId: number, changes: Schemas["EditPlanItemRequest"]) =>
  request<Schemas["PlanItemEditedView"]>("PATCH", `/api/rooms/${roomId}/plan-items/${itemId}`, changes);
