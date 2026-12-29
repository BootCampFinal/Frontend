import { useState } from "react";
import type { Spot } from "@/entities/plan-item";
import { addPlanItem } from "../api/add-plan-item";

/** 후보지를 날짜에 담는다. 담겼으면 저장된 버전을 돌려준다. */
export function useAddToPlan(roomId: number, onChanged: () => void) {
  const [step, setStep] = useState<"ready" | "adding" | "failed">("ready");

  async function add(placeId: number, spot: Spot) {
    setStep("adding");
    const added = await addPlanItem(roomId, placeId, spot).then(
      ({ version }) => version,
      () => undefined,
    );
    setStep(added !== undefined ? "ready" : "failed");
    onChanged(); // 실패했을 때도 받는다. 그사이 기간이 줄었거나 후보지가 지워졌을 수 있다
    return added;
  }

  return { step, add };
}
