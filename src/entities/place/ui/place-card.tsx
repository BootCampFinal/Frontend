import type { ReactNode } from "react";
import { cardLook, type CardLook } from "@/shared/ui";
import type { Place, Tag } from "../model/types";
import { TagBadge } from "./tag-badge";

type Props = {
  place: Place;
  tag?: Tag;
  /** 담은 날. 「1일차, 3일차」 */
  days?: string;
  look?: CardLook;
  /** 잡는 손잡이 자리 */
  grip?: ReactNode;
  /** 메뉴 버튼 자리 */
  menu?: ReactNode;
  /** 있으면 카드 어디를 눌러도 불린다. `grip`과 `menu`는 이 위에 있어야 눌린다. */
  onOpen?: () => void;
};

/** 후보지 카드. */
export function PlaceCard({ place, tag, days, look = "plain", grip, menu, onOpen }: Props) {
  return (
    <div className={`relative flex items-center gap-2 rounded-xl px-2 py-3 ${cardLook(look)}`}>
      {grip}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[5px]">
        <p className="w-full truncate text-body font-bold">
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className="block w-full cursor-pointer truncate text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-navy"
            >
              {place.name}
            </button>
          ) : (
            place.name
          )}
        </p>
        {place.address && <p className="w-full truncate text-caption text-ink-soft">{place.address}</p>}
        {(tag || days) && (
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {tag && <TagBadge tag={tag} />}
            {days && <p className="rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">{days}</p>}
          </div>
        )}
      </div>
      {menu}
    </div>
  );
}
