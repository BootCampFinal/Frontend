import Image from "next/image";
import type { Tag } from "../model/types";

const ICONS: Record<string, string> = { SIGHT: "sight", FOOD: "food", CAFE: "cafe", SHOP: "shop" };

/** 태그 그림. 직접 만든 태그는 기타와 같은 그림을 쓴다. */
export const tagIcon = (tag: Tag) => `/images/icons/tag-${ICONS[tag.code] ?? "etc"}.svg`;

/** 장소 종류. */
export function TagBadge({ tag }: { tag: Tag }) {
  return (
    <p className="flex h-6 max-w-full items-center gap-1 rounded-md bg-tile pr-2 pl-[7px] text-tag font-bold text-ink-soft">
      <Image src={tagIcon(tag)} alt="" width={13} height={13} className="shrink-0" />
      <span className="truncate">{tag.name}</span>
    </p>
  );
}
