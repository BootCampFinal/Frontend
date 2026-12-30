import { useEffect, useState } from "react";
import { fetchChanges, type ChangePage } from "../api/fetch-changes";
import { addPage, refreshPages } from "./join-pages";

/** 변경 기록. 회의실의 `version`이 바뀔 때마다 첫 쪽을 다시 받는다. */
export function useChanges(roomId: number, version: number) {
  const [page, setPage] = useState<ChangePage>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [more, setMore] = useState<"idle" | "loading" | "failed">("idle");

  useEffect(() => {
    let gone = false;
    fetchChanges(roomId).then(
      (first) => {
        if (gone) return;
        setPage((shown) => refreshPages(shown, first));
        setFailed(false);
      },
      () => {
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [roomId, version, tries]);

  function loadMore() {
    const before = page?.items.at(-1)?.id;
    if (!before || more === "loading") return;
    setMore("loading");
    fetchChanges(roomId, before).then(
      (next) => {
        setPage((shown) => addPage(shown, before, next));
        setMore("idle");
      },
      () => setMore("failed"),
    );
  }

  return {
    page,
    /** 보던 목록이 있으면 새로 받지 못해도 그대로 둔다. */
    failed: failed && !page,
    retry: () => {
      setFailed(false);
      setTries(tries + 1);
    },
    more,
    loadMore,
  };
}
