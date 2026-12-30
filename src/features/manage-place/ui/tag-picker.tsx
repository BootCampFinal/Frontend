import Image from "next/image";
import { tagIcon, type Tag } from "@/entities/place";

type Props = {
  tags: Tag[];
  tagId?: number;
  onPick: (tagId: number) => void;
  /** 지도 위의 좁은 창에서 쓰는 작은 모양 */
  small?: boolean;
};

const SMALL = "min-w-[65px] flex-1 px-2.5 lg:h-9 lg:min-w-0 lg:flex-none lg:px-[11px] lg:text-caption";

/** 태그를 하나 고르는 버튼들. */
export function TagPicker({ tags, tagId, onPick, small }: Props) {
  // 한계: 「새 태그」는 태그 만들기 이슈(26번)에서 넣는다.
  return (
    <div role="group" aria-label="태그" className={`flex flex-wrap ${small ? "gap-1.5" : "gap-[7px]"}`}>
      {tags.map((tag) => {
        const chosen = tag.id === tagId;
        return (
          <button
            key={tag.id}
            type="button"
            aria-pressed={chosen}
            onClick={() => onPick(tag.id)}
            className={`flex h-11 cursor-pointer items-center justify-center gap-[5px] rounded-full border text-label font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${small ? SMALL : "px-[13px] sm:h-10"} ${chosen ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-tile"}`}
          >
            <Image
              src={tagIcon(tag)}
              alt=""
              width={small ? 14 : 15}
              height={small ? 14 : 15}
              className={`${small ? "max-lg:hidden" : ""} ${chosen ? "brightness-0 invert" : ""}`}
            />
            {tag.name}
          </button>
        );
      })}
    </div>
  );
}
