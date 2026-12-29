import { useState } from "react";
import { ApiError } from "@/shared/api";
import { addPlace } from "../api/add-place";

type Options = { roomId: number; folderId: number; publicPlaceId: number; added: boolean; onChanged: () => void };

/** 찾은 곳을 폴더에 담는다. `added`는 서버가 이미 담은 곳이라고 알려 준 것이다. */
export function useAddPlace({ roomId, folderId, publicPlaceId, added, onChanged }: Options) {
  const [step, setStep] = useState<"ready" | "adding" | "added" | "failed">("ready");
  if (added && step !== "ready") setStep("ready"); // 담긴 뒤에는 `added`만 본다. 지워지면 다시 담을 수 있다
  const now = added ? "added" : step;

  async function add() {
    if (now === "added" || now === "adding") return;
    setStep("adding");
    try {
      await addPlace(roomId, publicPlaceId, folderId);
      setStep("added");
    } catch (error) {
      // CONFLICT는 그사이 다른 일행이 먼저 담은 것이다 (T-29)
      setStep(error instanceof ApiError && error.code === "CONFLICT" ? "added" : "failed");
    }
    onChanged(); // 실패했을 때도 받는다. 담으려던 폴더가 지워졌거나 권한이 바뀌었을 수 있다
  }

  return { step: now, add };
}
