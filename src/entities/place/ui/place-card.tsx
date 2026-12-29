import type { ReactNode } from "react";
import type { Place, Tag } from "../model/types";
import { TagBadge } from "./tag-badge";

type Props = {
  place: Place;
  tag?: Tag;
  /** 담은 날. 「1일차, 3일차」 */
  days?: string;
  /** 지도에서 이곳의 핀을 눌렀다. */
  chosen?: boolean;
  /** 메뉴 버튼 자리 */
  menu?: ReactNode;
};

/** 후보지 카드. */
export function PlaceCard({ place, tag, days, chosen = false, menu }: Props) {
  // 한계: 잡는 손잡이는 15번 이슈에서 넣는다.
  return (
    <li
      data-place={place.id}
      className={`flex items-center gap-2 rounded-xl border bg-white px-2 py-3 ${chosen ? "border-navy" : "border-line"}`}
    >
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
