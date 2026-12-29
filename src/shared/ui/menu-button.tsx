"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";

const WIDTH = 212;
const EDGE = 8; // 화면 가장자리와 띄우는 거리

export type MenuItem = {
  label: string;
  icon: string;
  /** 누르기 전에 알아야 할 것. 이름 아래에 작게 보인다. */
  detail?: string;
  /** 지우거나 빼는 것은 빨간 글자로 보인다. */
  danger?: boolean;
  onPick: () => void;
};

type Props = {
  /** 화면 읽기 프로그램이 읽을 이름. 「태종대 메뉴」 */
  label: string;
  items: MenuItem[];
  /** 메뉴가 버튼의 어느 쪽으로 펼쳐지는지 */
  side: "left" | "right";
  /** 버튼 가운데에서 메뉴 위쪽까지의 거리 */
  below: number;
  className?: string;
};

/** 세로 점 버튼. 누르면 할 일을 고르는 작은 메뉴가 뜬다. */
export function MenuButton({ label, items, side, below, className = "" }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number }>();

  function open() {
    const { left, top, width, height } = button.current!.getBoundingClientRect();
    const x = left + width / 2;
    const tall = items.reduce((sum, { detail }) => sum + (detail ? 62 : 44), 14);
    setPlace({
      left: within(side === "right" ? x + 2 : x + 6 - WIDTH, innerWidth - WIDTH),
      top: within(top + height / 2 + below, innerHeight - tall),
    });
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={open}
        className={`flex h-12 shrink-0 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy ${className}`}
      >
        <Image src="/images/icons/dots.svg" alt="" width={18} height={18} />
      </button>
      {place && <Menu label={label} items={items} place={place} onClose={() => setPlace(undefined)} />}
    </>
  );
}

const within = (wanted: number, most: number) => Math.max(EDGE, Math.min(wanted, most - EDGE));

type MenuProps = { label: string; items: MenuItem[]; place: { left: number; top: number }; onClose: () => void };

function Menu({ label, items, place, onClose }: MenuProps) {
  const menu = useRef<HTMLDialogElement>(null);

  // 스크롤되는 칸에 잘리지 않게 맨 위에 띄운다. Dialog처럼 화면에서 빠지기 전에 닫아야 초점이 버튼으로 돌아간다
  useLayoutEffect(() => {
    const box = menu.current;
    box?.showModal();
    return () => box?.close();
  }, []);

  return (
    <dialog
      ref={menu}
      aria-label={label}
      onClose={(event) => !event.currentTarget.open && onClose()} // 개발 모드에서는 닫혔다가 다시 열린다
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && isOutside(event)) onClose();
      }}
      className="fixed m-0 max-h-none max-w-none rounded-[14px] border border-line bg-white p-1.5 text-ink shadow-menu backdrop:bg-transparent"
      style={{ ...place, width: WIDTH }}
    >
      {items.map(({ label, icon, detail, danger, onPick }) => (
        <button
          key={label}
          type="button"
          onClick={() => {
            onClose();
            onPick();
          }}
          className={`flex w-full cursor-pointer items-center gap-[11px] rounded-[9px] px-3 text-left text-label font-bold hover:bg-navy-soft focus-visible:bg-navy-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy ${detail ? "h-[62px]" : "h-11"} ${danger ? "text-danger" : ""}`}
        >
          <Image src={`/images/icons/${icon}.svg`} alt="" width={18} height={18} />
          <span>
            {label}
            {detail && <span className="block text-caption font-normal text-ink-soft">{detail}</span>}
          </span>
        </button>
      ))}
    </dialog>
  );
}

/** 메뉴의 가장자리 여백을 누른 것은 바깥이 아니다. */
function isOutside({ currentTarget, clientX, clientY }: PointerEvent) {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}
