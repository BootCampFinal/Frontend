import type { Spot } from "@/entities/plan-item";
import { request, type Schemas } from "@/shared/api";

export const addPlanItem = (roomId: number, placeId: number, spot: Spot) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/plan-items`, { placeId, ...spot });
