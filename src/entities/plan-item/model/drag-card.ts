import type { PlanItem } from "./plan-items";

/** 끌고 있는 카드. `item`과 그 순서가 없으면 아직 담지 않은 후보지 카드다. */
export type DragCard = { placeId: number; item?: PlanItem; order?: number };
