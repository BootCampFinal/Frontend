import { useRef, useState } from "react";
import type { Place } from "@/entities/place";
import type { RoomState } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { withObject } from "@/shared/lib";
import type { ToastContent } from "@/shared/ui";
import { deletePlace } from "../api/delete-place";

/** 화면에서 먼저 지운 후보지. `savedAt`은 저장된 버전이고, 저장하는 중이면 없다. */
type Deletion = { placeId: number; savedAt?: number };

type Options = { state: RoomState; onToast: (toast?: ToastContent) => void; onChanged: () => void };

/**
 * 후보지를 묻지 않고 바로 지운다. 담겨 있던 모든 날짜에서도 빠진다 (F-PLACE-05).
 * 저장을 기다리지 않고 `places`와 `planItems`에서 먼저 빼고, 실패하면 다시 넣고 알린다.
 */
export function useDeletePlace({ state, onToast, onChanged }: Options) {
  const { room, version } = state;
  const [deletions, setDeletions] = useState<Deletion[]>([]);
  const failures = useRef(0);
  // 지운 것이 회의실 상태에 들어올 때까지만 숨긴다. 화면의 버전을 올리지는 않는다 (08 0.1)
  const isWaiting = ({ savedAt }: Deletion) => savedAt === undefined || savedAt > version;

  async function remove(place: Place) {
    const placeId = place.id;
    const before = failures.current;
    const saved = (savedAt: number) => setDeletions((list) => list.map((each) => (each.placeId === placeId ? { ...each, savedAt } : each)));
    onToast(undefined);
    setDeletions((list) => [...list.filter(isWaiting), { placeId }]);
    let undoId: number | undefined; // 다른 사람이 먼저 지운 것은 되돌릴 수 없어 없다
    try {
      const removed = await deletePlace(room.id, placeId);
      saved(removed.version);
      undoId = removed.undoId;
    } catch (error) {
      if (error instanceof ApiError && error.code === "NOT_FOUND") saved(version + 1); // 그사이 다른 사람이 먼저 지웠다
      else {
        setDeletions((list) => list.filter((each) => each.placeId !== placeId));
        failures.current++;
        onChanged(); // 권한이 바뀌었을 수 있다
        return onToast({ text: "후보지를 지우지 못했어요", onRetry: () => remove(place) });
      }
    }
    onChanged();
    // 그사이 다른 것을 지우지 못했으면 그 알림과 「다시 하기」를 덮지 않는다. 「되돌리기」가 붙는 알림은 따로 쌓여 덮지 않는다
    if (undoId === undefined && failures.current > before) return;
    onToast({ icon: "trash-white", text: `${withObject(place.name)} 지웠어요`, undoId });
  }

  const hidden = new Set(deletions.filter(isWaiting).map(({ placeId }) => placeId));
  return {
    places: state.places.filter(({ id }) => !hidden.has(id)),
    planItems: state.planItems.filter(({ placeId }) => !hidden.has(placeId)),
    deleting: deletions.some(({ savedAt }) => savedAt === undefined),
    remove,
  };
}
