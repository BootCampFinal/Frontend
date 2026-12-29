import Image from "next/image";
import type { ReactNode } from "react";
import { cardLook, type CardLook } from "@/shared/ui";

type Props = {
  /** 그날의 몇 번째인지. 1부터 센다. */
  order: number;
  color: string;
  name: string;
  /** 시작 시각. 「13:00」 */
  time: string | null;
  memo: string | null;
  /** 태그 자리 */
  children?: ReactNode;
  look?: CardLook;
  /** 잡는 손잡이 자리 */
  grip?: ReactNode;
  /** 메뉴 버튼 자리 */
  menu?: ReactNode;
};

/** 일정 카드. */
export function PlanItemCard({ order, color, name, time, memo, children, look = "plain", grip, menu }: Props) {
  return (
    <div className={`flex items-center gap-2.5 rounded-xl py-3 pr-2.5 pl-2 ${cardLook(look)}`}>
      {grip}
      <span
        className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-[14px] border-[3.5px] bg-white text-[13px] font-bold text-navy"
        style={{ borderColor: color }}
      >
        {order}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[5px]">
        <p className="w-full truncate text-body font-bold">{name}</p>
        {(children || time) && (
          <div className="flex max-w-full min-w-0 items-center gap-[7px]">
            {children}
            {time && (
              <p className="flex shrink-0 items-center gap-[3px] text-caption text-ink-soft">
                <Image src="/images/icons/clock-small.svg" alt="" width={13} height={13} />
                {time}
              </p>
            )}
          </div>
        )}
        {memo && <p className="w-full truncate text-caption text-ink-soft">{memo}</p>}
      </div>
      {menu}
    </div>
  );
}
