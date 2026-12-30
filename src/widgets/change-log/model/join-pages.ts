import type { ChangePage } from "../api/fetch-changes";

/** 새로 받은 첫 쪽을 보던 목록 위에 얹는다. 그사이 고쳐지거나 없어진 줄도 첫 쪽을 따른다. */
export function refreshPages(shown: ChangePage | undefined, first: ChangePage): ChangePage {
  const oldest = first.items.at(-1)?.id;
  if (!shown || !first.hasNext || !oldest) return first;
  const older = shown.items.filter(({ id }) => id < oldest);
  // 겹치는 줄이 없으면 한 쪽보다 많이 늘어 사이가 비었을 수 있다. 첫 쪽부터 다시 펼치게 한다
  if (older.length === 0 || older.length === shown.items.length) return first;
  return { items: [...first.items, ...older], hasNext: shown.hasNext };
}

/** `before` 다음 쪽을 아래에 붙인다. 받는 사이에 목록의 끝이 바뀌었으면 붙이지 않는다. */
export function addPage(shown: ChangePage | undefined, before: number, next: ChangePage) {
  if (shown?.items.at(-1)?.id !== before) return shown;
  return { items: [...shown.items, ...next.items], hasNext: next.hasNext };
}
