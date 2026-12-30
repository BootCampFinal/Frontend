import { useRef, useState } from "react";
import { moveItem, type PlanItem, type Spot } from "@/entities/plan-item";
import type { Queue } from "@/shared/lib";
import { movePlanItem } from "../api/move-plan-item";

/** 화면에서 먼저 옮긴 것. `savedAt`은 저장된 버전이고, 저장하는 중이면 없다. */
type Move = { key: symbol; itemId: number; spot: Spot; savedAt?: number };

type Options = { roomId: number; items: PlanItem[]; version: number; inOrder: Queue; onChanged: () => void };

/**
 * 일정의 순서와 날짜를 바꾼다. 저장을 기다리지 않고 `items`에서 먼저 옮기고, 실패하면 전 자리로 돌린다.
 * `items`와 `version`에는 회의실 상태(API-11)를 그대로 넣는다. `inOrder`는 일정을 바꾸는 일끼리 같이 쓰는 줄이다.
 */
export function useMovePlanItem({ roomId, items, version, inOrder, onChanged }: Options) {
  const [moves, setMoves] = useState<Move[]>([]);
  const newest = useRef(new Map<number, symbol>()); // 항목마다 마지막으로 옮긴 것
  // 저장한 것이 회의실 상태에 들어올 때까지만 겹쳐 그린다. 화면의 버전을 올리지는 않는다 (08 0.1)
  const isWaiting = ({ savedAt }: Move) => savedAt === undefined || savedAt > version;

  /**
   * 빨리 여러 번 눌러도 누른 차례대로 하나씩 저장한다.
   * 실패했어도 그 뒤에 같은 항목을 또 옮겼으면 replaced다. 다시 하면 나중에 옮긴 자리가 틀어지므로 알리지 않는다.
   */
  function move(itemId: number, spot: Spot): Promise<"saved" | "failed" | "replaced"> {
    const key = Symbol();
    newest.current.set(itemId, key);
    setMoves((list) => [...list.filter(isWaiting), { key, itemId, spot }]);
    return inOrder(async () => {
      try {
        const { version: savedAt } = await movePlanItem(roomId, itemId, spot);
        setMoves((list) => list.map((each) => (each.key === key ? { ...each, savedAt } : each)));
        return "saved";
      } catch {
        setMoves((list) => list.filter((each) => each.key !== key));
        return newest.current.get(itemId) === key ? "failed" : "replaced";
      } finally {
        onChanged(); // 실패했을 때도 받는다. 그사이 지워졌거나 권한이 바뀌었을 수 있다
      }
    });
  }

  const shown = moves.filter(isWaiting).reduce((now, { itemId, spot }) => moveItem(now, itemId, spot), items);
  return { items: shown, moving: moves.some(({ savedAt }) => savedAt === undefined), move };
}
