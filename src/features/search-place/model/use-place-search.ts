import { useEffect, useState } from "react";
import { searchPlaces, type FoundPlace } from "../api/search-places";

type Ask = { q: string; page: number };
type Found = { ask: Ask; items: FoundPlace[]; hasNext: boolean };

/** 글자를 다 적을 때까지 기다리는 시간. 한 글자마다 서버를 부르지 않는다. */
const PAUSE = 300;

/** 서버는 띄어쓰기와 기호를 빼고 찾는다. 남는 글자가 없으면 찾지 않는다. */
const searchable = (text: string) => (/[\p{L}\p{M}\p{N}]/u.test(text) ? text.trim() : "");

/** 적는 대로 장소를 찾는다. 새 결과가 올 때까지 앞의 결과가 남아 있다. */
export function usePlaceSearch(roomId: number) {
  const [text, setText] = useState("");
  const [ask, setAsk] = useState<Ask>({ q: "", page: 1 });
  const [found, setFound] = useState<Found>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!ask.q) return;
    let gone = false;
    const timer = setTimeout(
      () =>
        searchPlaces(roomId, ask.q, ask.page).then(
          ({ items, hasNext }) => {
            if (gone) return;
            setFound((before) => ({ ask, hasNext, items: ask.page > 1 && before ? [...before.items, ...items] : items }));
          },
          () => {
            if (!gone) setFailed(true);
          },
        ),
      ask.page > 1 ? 0 : PAUSE,
    );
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
      send({ q: searchable(next), page: 1 });
    },
    more: () => send({ ...ask, page: ask.page + 1 }),
    retry: () => send({ ...ask }),
    /** 찾을 글자가 없으면 결과도 없다. */
    found: ask.q ? found : undefined,
    loading: ask.q !== "" && !failed && found?.ask !== ask,
    /** first는 처음 찾기, more는 더 보기가 실패한 것이다. */
    failed: failed && (ask.page > 1 ? "more" : "first"),
  };
}
