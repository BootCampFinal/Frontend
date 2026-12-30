import Image from "next/image";
import { tagIcon, type Tag } from "@/entities/place";

type Props = {
  tags: Tag[];
  tagId?: number;
  onPick: (tagId: number) => void;
  /** 「새 태그」를 눌렀다. */
  onNewTag: () => void;
  /** 지도 위의 좁은 창에서 쓰는 작은 모양 */
  small?: boolean;
};

const CHIP =
  "flex h-11 cursor-pointer items-center justify-center gap-[5px] rounded-full text-label font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";
const SMALL = "px-2.5 lg:h-9 lg:px-[11px] lg:text-caption";
/** 좁은 화면에서는 처음부터 있는 태그 다섯 개가 한 줄을 채운다. 만든 태그는 이름만큼만 넓다. */
const FILL = "min-w-[65px] flex-1 lg:min-w-0 lg:flex-none";

/** 태그를 하나 고르는 버튼들. 끝에 새 태그를 만드는 버튼이 있다. */
export function TagPicker({ tags, tagId, onPick, onNewTag, small }: Props) {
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
            className={`${CHIP} border ${small ? `${SMALL} ${tag.code === "CUSTOM" ? "" : FILL}` : "px-[13px] sm:h-10"} ${chosen ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-tile"}`}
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
      <button
        type="button"
        onClick={onNewTag}
        className={`${CHIP} bg-tile px-[13px] text-ink-soft hover:brightness-95 ${small ? "lg:h-9 lg:text-caption" : "sm:h-10"}`}
      >
        <Image src="/images/icons/plus-soft.svg" alt="" width={15} height={15} />
        새 태그
      </button>
    </div>
  );
}
