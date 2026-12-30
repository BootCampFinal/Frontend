import { useRef, useState } from "react";
import type { Folder, Place } from "@/entities/place";
import type { RoomState } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { createQueue, withObject } from "@/shared/lib";
import type { ToastContent } from "@/shared/ui";
import { editPlace } from "../api/edit-place";

/** 옮긴 곳. 폴더이거나 지도의 자리다. */
type To = Pick<Place, "folderId"> | Pick<Place, "latitude" | "longitude">;
/** 화면에서 먼저 옮긴 후보지. `savedAt`은 저장된 버전이고, 저장하는 중이면 없다. */
type Move = { id: number; placeId: number; to: To; savedAt?: number };

type Options = { state: RoomState; onToast: (toast?: ToastContent) => void; onChanged: () => void };

/**
 * 후보지를 다른 폴더로 옮기거나 핀의 자리를 고친다. 날짜에 담긴 것은 그대로다 (F-FOLDER-02, F-PLACE-02).
 * 저장을 기다리지 않고 돌려주는 `state`에서 먼저 옮기고, 실패하면 되돌리고 알린다.
 */
export function useMovePlace({ state, onToast, onChanged }: Options) {
  const { room, version } = state;
  const [moves, setMoves] = useState<Move[]>([]);
  const [inOrder] = useState(createQueue); // 같은 곳을 빨리 두 번 옮겨도 나중 것이 남는다
  const lastId = useRef(0);
  const newest = useRef(new Map<string, number>()); // 후보지의 폴더와 자리마다 마지막으로 옮긴 것
  const failures = useRef(0);
  // 옮긴 것이 회의실 상태에 들어올 때까지만 바꿔 보인다. 화면의 버전을 올리지는 않는다 (08 0.1)
  const isWaiting = ({ savedAt }: Move) => savedAt === undefined || savedAt > version;

  async function save(place: Place, to: To, done: ToastContent, failed: string) {
    const id = ++lastId.current;
    const what = `${place.id} ${Object.keys(to)}`;
    const before = failures.current;
    newest.current.set(what, id);
    onToast(undefined);
    setMoves((list) => [...list.filter(isWaiting), { id, placeId: place.id, to }]);
    try {
      const { version: savedAt } = await inOrder(() => editPlace(room.id, place.id, to));
      setMoves((list) => list.map((each) => (each.id === id ? { ...each, savedAt } : each)));
      // 그사이 다른 곳을 옮기지 못했으면 그 알림과 「다시 하기」를 덮지 않는다
      if (failures.current === before) onToast(done);
    } catch (error) {
      setMoves((list) => list.filter((each) => each.id !== id));
      // 그 뒤에 또 옮겼으면 알리지 않는다. 다시 하면 나중에 옮긴 것이 틀어진다
      if (newest.current.get(what) === id) {
        failures.current++;
        const gone = error instanceof ApiError && error.code === "NOT_FOUND"; // 그사이 후보지나 폴더가 지워졌으면 다시 할 수 없다
        onToast({ icon: "warning-white", text: failed, onRetry: gone ? undefined : () => save(place, to, done, failed) });
      }
    }
    onChanged(); // 실패했을 때도 받는다. 그사이 지워졌거나 권한이 바뀌었을 수 있다
  }

  const waiting = moves.filter(isWaiting);
  return {
    state: {
      ...state,
      places: state.places.map((place): Place =>
        Object.assign({}, place, ...waiting.filter(({ placeId }) => placeId === place.id).map(({ to }) => to)),
      ),
    },
    saving: moves.some(({ savedAt }) => savedAt === undefined),
    move(place: Place, { id, name, isDefault }: Folder) {
      const where = isDefault ? "기본 폴더로" : `‘${name}’ 폴더로`;
      save(place, { folderId: id }, { icon: "folder-white", text: `${withObject(place.name)} ${where} 옮겼어요` }, "다른 폴더로 옮기지 못했어요");
    },
    movePin: (place: Place, { latitude, longitude }: Pick<Place, "latitude" | "longitude">) =>
      save(place, { latitude, longitude }, { icon: "pin-white", text: `${place.name} 핀을 옮겼어요` }, "핀을 옮기지 못했어요"),
  };
}
