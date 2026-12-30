import { useState } from "react";
import type { PlanItem } from "@/entities/plan-item";
import { ApiError } from "@/shared/api";
import type { Queue } from "@/shared/lib";
import { removePlanItem } from "../api/remove-plan-item";

/** 화면에서 먼저 뺀 것. `savedAt`은 저장된 버전이고, 저장하는 중이면 없다. */
type Removal = { itemId: number; savedAt?: number };

type Options = { roomId: number; items: PlanItem[]; version: number; inOrder: Queue; onChanged: () => void };

/** 일정에서 뺀다. 저장을 기다리지 않고 `items`에서 먼저 빼고, 실패하면 다시 넣는다. 후보지는 폴더에 남는다 (F-PLAN-04). */
export function useRemovePlanItem({ roomId, items, version, inOrder, onChanged }: Options) {
  const [removals, setRemovals] = useState<Removal[]>([]);
  // 뺀 것이 회의실 상태에 들어올 때까지만 숨긴다
  const isWaiting = ({ savedAt }: Removal) => savedAt === undefined || savedAt > version;

  /** 빼지 못했으면 undefined. 그사이 다른 사람이 먼저 뺀 것도 뺀 것이지만 되돌릴 수 없어 `undoId`가 없다. */
  function remove(itemId: number) {
    setRemovals((list) => [...list.filter(isWaiting), { itemId }]);
    return inOrder(async (): Promise<{ undoId?: number } | undefined> => {
      try {
        const { undoId, version: savedAt } = await removePlanItem(roomId, itemId);
        setRemovals((list) => list.map((each) => (each.itemId === itemId ? { ...each, savedAt } : each)));
        return { undoId };
      } catch (error) {
        setRemovals((list) => list.filter((each) => each.itemId !== itemId));
        return error instanceof ApiError && error.code === "NOT_FOUND" ? {} : undefined;
      } finally {
        onChanged(); // 실패했을 때도 받는다. 그사이 지워졌거나 권한이 바뀌었을 수 있다
      }
    });
  }

  const hidden = new Set(removals.filter(isWaiting).map(({ itemId }) => itemId));
  return {
    items: items.filter(({ id }) => !hidden.has(id)),
    removing: removals.some(({ savedAt }) => savedAt === undefined),
    remove,
  };
}
