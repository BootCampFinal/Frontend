import type { TagCode } from "../model/room-pins";

const ETC =
  "M20 10C20 14.993 14.461 20.193 12.601 21.799A1 1 0 0 1 11.399 21.799C9.539 20.193 4 14.993 4 10A8 8 0 0 1 20 10ZM15 10A3 3 0 1 1 9 10A3 3 0 0 1 15 10Z";

/** 피그마의 「아이콘/명소」 등. 직접 만든 태그는 기타와 같은 모양이다. */
const PATHS: Record<TagCode, string> = {
  SIGHT: "M3 22H21M6 18V11M10 18V11M14 18V11M18 18V11M12 2L20 7H4Z",
  FOOD: "M3 2V9C3 10.1 3.9 11 5 11H9A2 2 0 0 0 11 9V2M7 2V22M21 15V2A5 5 0 0 0 16 7V13C16 14.1 16.9 15 18 15ZM21 15V22",
  CAFE: "M6 2V4M10 2V4M14 2V4M16 8A1 1 0 0 1 17 9V17A4 4 0 0 1 13 21H7A4 4 0 0 1 3 17V9A1 1 0 0 1 4 8H18A4 4 0 0 1 18 16H17",
  SHOP: "M6 2L3 6V20A2 2 0 0 0 5 22H19A2 2 0 0 0 21 20V6L18 2ZM3 6H21M16 10A4 4 0 0 1 8 10",
  ETC,
  CUSTOM: ETC,
};

type TagIconProps = { code: TagCode; x: number; y: number; size: number; strokeWidth: number };

/** 다른 svg 안에 놓는 태그 그림. 크기와 선 굵기는 바깥 svg의 단위로 적는다. */
export function TagIcon({ code, x, y, size, strokeWidth }: TagIconProps) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" className="overflow-visible">
      <path
        d={PATHS[code]}
        fill="none"
        strokeWidth={(strokeWidth * 24) / size}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-navy"
      />
    </svg>
  );
}
