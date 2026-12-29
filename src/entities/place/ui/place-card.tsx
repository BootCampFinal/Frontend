import type { ReactNode } from "react";
import type { Place, Tag } from "../model/types";
import { TagBadge } from "./tag-badge";

type Props = {
  place: Place;
  tag?: Tag;
  /** 담은 날. 「1일차, 3일차」 */
  days?: string;
  /** 메뉴 버튼 자리 */
  menu?: ReactNode;
};

/** 후보지 카드. */
export function PlaceCard({ place, tag, days, menu }: Props) {
  // 한계: 잡는 손잡이는 15번 이슈에서 넣는다.
  return (
    <li className="flex items-center gap-2 rounded-xl border border-line bg-white px-2 py-3">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[5px]">
        <p className="w-full truncate text-body font-bold">{place.name}</p>
        {place.address && <p className="w-full truncate text-caption text-ink-soft">{place.address}</p>}
        {(tag || days) && (
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {tag && <TagBadge tag={tag} />}
            {days && <p className="rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">{days}</p>}
          </div>
        )}
      </div>
      {menu}
    </li>
  );
}
