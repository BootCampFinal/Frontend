import Image from "next/image";
import { useSyncExternalStore } from "react";
import type { Area } from "@/features/search-place";
import type { OpenMap } from "../model/open-map";

/** 결과를 보다가 지도를 옮기면 나오는 버튼. 옮긴 곳에서 다시 찾는다. */
export function SearchHereButton({ on, onSearch }: { on: OpenMap; onSearch: (area: Area) => void }) {
  const strayed = useSyncExternalStore(on.search.onStray, on.search.strayed);
  if (!strayed) return null;
  return (
    <button
      type="button"
      onClick={() => onSearch(on.search.here())}
      className="pointer-events-auto mt-4 flex h-11 cursor-pointer items-center gap-[7px] self-center rounded-full bg-white pr-[18px] pl-4 text-label font-bold text-navy shadow-card hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
    >
      <Image src="/images/icons/refresh-navy.svg" alt="" width={17} height={17} />
      이 지역에서 다시 찾기
    </button>
  );
}
