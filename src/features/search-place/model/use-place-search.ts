import { useEffect, useState } from "react";
import { searchPlaces, type Area, type FoundPlace, type Spot } from "../api/search-places";
import { locate } from "./locate";
import { readQuery } from "./read-query";

/** spot은 현재 위치다. 아직 묻지 않았으면 없고, 쓰지 않기로 했으면 null이다. */
type Ask = { q: string; page: number; area?: Area; spot?: Spot | null };
type Found = { ask: Ask; spot: Spot | null; items: FoundPlace[]; hasNext: boolean };

/** 글자를 다 적을 때까지 기다리는 시간. 한 글자마다 서버를 부르지 않는다. */
const PAUSE = 300;

/** 적는 대로 장소를 찾는다. 새 결과가 올 때까지 앞의 결과가 남아 있다. `look`은 보고 있는 지도의 범위를 준다. */
export function usePlaceSearch(roomId: number, look: () => Area | undefined) {
  const [text, setText] = useState("");
  const [ask, setAsk] = useState<Ask>({ q: "", page: 1 });
  const [found, setFound] = useState<Found>();
  const [failed, setFailed] = useState(false);
  const query = readQuery(text);

  useEffect(() => {
    if (!ask.q) return;
    let gone = false;
    async function search() {
      const spot = ask.spot ?? (ask.spot === undefined && readQuery(ask.q).near ? await locate() : null);
      if (gone) return;
      try {
        const { items, hasNext } = await searchPlaces(roomId, ask.q, ask.page, ask.area, spot);
        if (!gone) setFound((before) => ({ ask, spot, hasNext, items: ask.page > 1 && before ? [...before.items, ...items] : items }));
      } catch {
        if (!gone) setFailed(true);
      }
    }
    const timer = setTimeout(search, ask.spot === undefined ? PAUSE : 0);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [roomId, ask]);

  function send(next: Ask) {
    setAsk(next);
    setFailed(false);
  }

  return {
    text,
    type: (next: string) => {
      setText(next);
      send({ q: readQuery(next).searchable ? next.trim() : "", page: 1, area: look() });
    },
    /** 옮긴 지도에서 다시 찾는다. 「근처」를 적었어도 현재 위치 대신 이 범위를 쓴다. */
    searchHere: (area: Area) => send({ ...ask, page: 1, area, spot: null }),
    // 그사이 지도를 옮겼어도 처음 찾은 곳을 기준으로 이어서 받는다
    more: () => send({ ...ask, page: ask.page + 1, spot: found?.spot ?? null }),
    retry: () => send({ ...ask }),
    /** 찾을 글자가 없으면 결과도 없다. */
    found: ask.q ? found : undefined,
    /** 결과가 보고 있는 지도에 따라 달라진다. */
    followsMap: query.followsMap,
    /** 「근처」만 적어서 무엇을 찾을지 모른다. */
    onlyNear: query.near && !query.searchable,
    loading: ask.q !== "" && !failed && found?.ask !== ask,
    /** first는 처음 찾기, more는 더 보기가 실패한 것이다. */
    failed: failed && (ask.page > 1 ? "more" : "first"),
  };
}
