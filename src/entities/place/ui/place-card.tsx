import type { Place, Tag } from "../model/types";
import { TagBadge } from "./tag-badge";

/** 후보지 카드. */
export function PlaceCard({ place, tag }: { place: Place; tag?: Tag }) {
  // 한계: 잡는 손잡이(15번)와 메뉴(23번), 일차 배지(9번)는 그 이슈에서 넣는다.
  return (
    <li className="flex flex-col items-start gap-[5px] rounded-xl border border-line bg-white p-3">
      <p className="w-full truncate text-body font-bold">{place.name}</p>
      {place.address && <p className="w-full truncate text-caption text-ink-soft">{place.address}</p>}
      {tag && <TagBadge tag={tag} />}
    </li>
  );
}
