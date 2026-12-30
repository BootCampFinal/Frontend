import type { Spot } from "@/entities/plan-item";
import { request, type Schemas } from "@/shared/api";

export const movePlanItem = (roomId: number, itemId: number, spot: Spot) =>
  request<Schemas["PlanItemMovedView"]>("PUT", `/api/rooms/${roomId}/plan-items/${itemId}/position`, spot);
