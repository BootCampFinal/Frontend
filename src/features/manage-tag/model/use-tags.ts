import { useState } from "react";
import type { Tag } from "@/entities/place";
import type { RoomState } from "@/entities/room";

/** 만들거나 지운 태그와 저장된 버전 */
type Change = { tag: Tag; removed: boolean; savedAt: number };

/** 만들거나 지운 태그를 회의실 상태를 다시 받기 전에도 `state`에 넣고 뺀다. 지운 태그를 단 곳은 기타로 바뀐다 (T-32). */
export function useTags(state: RoomState) {
  const [changes, setChanges] = useState<Change[]>([]);
  // 바꾼 것이 회의실 상태에 들어올 때까지만 쓴다. 화면의 버전을 올리지는 않는다 (08 0.1)
  const isWaiting = ({ savedAt }: Change) => savedAt > state.version;
  const waiting = changes.filter(isWaiting);
  const removed = new Set(waiting.flatMap((change) => (change.removed ? [change.tag.id] : [])));
  const added = waiting.filter((change) => !change.removed).map(({ tag }) => tag);
  const etc = state.tags.find(({ code }) => code === "ETC");
  const add = (change: Change) => setChanges((list) => [...list.filter(isWaiting), change]);

  return {
    state: {
      ...state,
      tags: [...state.tags, ...added].filter(({ id }) => !removed.has(id)),
      places: removed.size && etc ? state.places.map((place) => (removed.has(place.tagId) ? { ...place, tagId: etc.id } : place)) : state.places,
    },
    onMade: (tag: Tag, savedAt: number) => add({ tag, savedAt, removed: false }),
    /** `savedAt`이 없으면 다른 사람이 먼저 지운 것이다. */
    onRemoved: (tag: Tag, savedAt = state.version + 1) => add({ tag, savedAt, removed: true }),
  };
}
