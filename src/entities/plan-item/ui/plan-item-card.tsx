import type { ReactNode } from "react";

type Props = {
  /** 그날의 몇 번째인지. 1부터 센다. */
  order: number;
  color: string;
  name: string;
  /** 태그 자리. 시각과 메모는 10번 이슈에서 넣는다. */
  children?: ReactNode;
  /** 메뉴 버튼 자리 */
  menu?: ReactNode;
};

/** 일정 카드. */
export function PlanItemCard({ order, color, name, children, menu }: Props) {
  // 한계: 잡는 손잡이는 15번 이슈에서 넣는다.
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white py-3 pr-2.5 pl-2">
      <span
        className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-[14px] border-[3.5px] bg-white text-[13px] font-bold text-navy"
        style={{ borderColor: color }}
      >
        {order}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[5px]">
        <p className="w-full truncate text-body font-bold">{name}</p>
        {children}
      </div>
      {menu}
    </div>
  );
}
