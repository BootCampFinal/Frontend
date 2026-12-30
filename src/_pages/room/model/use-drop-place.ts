import { useLayoutEffect, useRef, useState } from "react";
import { moveItem, type PlanItem, type Spot } from "@/entities/plan-item";
import type { RoomState } from "@/entities/room";
import { useAddToPlan } from "@/features/add-to-plan";
import { createQueue } from "@/shared/lib";
import type { ToastContent } from "@/shared/ui";

/** 화면에 먼저 담은 후보지. `savedAt`은 저장된 버전이고, 저장하는 중이면 없다. */
type Added = { id: number; placeId: number; spot: Spot; savedAt?: number };

type Options = { state: RoomState; onToast: (toast?: ToastContent) => void; onChanged: () => void };

/**
 * 끌어다 놓은 후보지를 날짜에 담는다. 저장을 기다리지 않고 놓은 자리에 보이고, 실패하면 빼고 알린다.
 * `items`에서 담는 중인 것은 번호가 0보다 작다.
 */
export function useDropPlace({ state, onToast, onChanged }: Options) {
  const { room, version, places, planItems } = state;
  const { add } = useAddToPlan(room.id, onChanged);
  const [added, setAdded] = useState<Added[]>([]);
  const [inOrder] = useState(createQueue); // 빨리 여러 개를 놓아도 놓은 차례대로 담는다
  const lastId = useRef(0);
  const latest = useRef(places); // 저장이 끝났을 때 남아 있는 후보지를 알려고 둔다
  useLayoutEffect(() => void (latest.current = places), [places]);
  const isWaiting = ({ savedAt }: Added) => savedAt === undefined || savedAt > version;

  async function drop(placeId: number, spot: Spot) {
    const id = --lastId.current;
    onToast(undefined);
    setAdded((list) => [...list.filter(isWaiting), { id, placeId, spot }]);
    const savedAt = await inOrder(() => add(placeId, spot));
    if (savedAt !== undefined) return setAdded((list) => list.map((each) => (each.id === id ? { ...each, savedAt } : each)));
    setAdded((list) => list.filter((each) => each.id !== id));
    if (!latest.current.some((place) => place.id === placeId)) return; // 그사이 후보지를 지웠으면 다시 할 수 없다
    onToast({ text: "날짜에 담지 못했어요", onRetry: () => drop(placeId, spot) });
  }

  const isHere = ({ placeId }: Added) => places.some(({ id }) => id === placeId); // 담는 사이 후보지를 지웠을 수 있다
  const items = added.filter((each) => isWaiting(each) && isHere(each)).reduce<PlanItem[]>((now, { id, placeId, spot }) => {
    const item = { id, placeId, dayNumber: spot.dayNumber, position: 0, startTime: null, memo: null, createdByNickname: "" };
    return moveItem([...now, item], id, spot);
  }, planItems);
  return { items, saving: added.some(({ savedAt }) => savedAt === undefined), drop };
}
