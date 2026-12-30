"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, type ReactNode } from "react";

type Props = {
  onClose: () => void;
  /** 저장하는 중처럼 닫으면 안 되는 동안 켠다. `DialogHeader`에도 함께 넘긴다. */
  locked?: boolean;
  /** `locked`인 동안 닫으려 하면 불린다. 저장하지 못한 것이 있는지 물을 때 쓴다. */
  onBlocked?: () => void;
  /** 제목 글자의 id */
  labelledBy: string;
  /** 좁은 화면에서 화면을 다 채우지 않고 아래에서 올라온 창으로 보인다. */
  sheet?: boolean;
  /** 넓은 화면의 너비와 바탕색 */
  className: string;
  children: ReactNode;
};

/** 화면 위에 뜨는 창. 바깥의 어두운 곳을 누르거나 Esc를 누르면 닫힌다. */
export function Dialog({ onClose, locked, onBlocked, labelledBy, sheet, className, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  // 화면에서 빠지기 전에 닫아야 창을 연 버튼으로 초점이 돌아가므로 useLayoutEffect다
  useLayoutEffect(() => {
    const box = dialog.current;
    box?.showModal();
    return () => box?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        if (!locked) return;
        event.preventDefault(); // Esc
        onBlocked?.();
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        if (!locked) return onClose();
        event.currentTarget.showModal(); // 크롬은 Esc를 두 번 누르면 막아도 닫는다
        onBlocked?.();
      }}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (locked) onBlocked?.();
        else onClose();
      }}
      className={`max-h-none max-w-none overscroll-contain text-ink backdrop:bg-ink-strong/42 sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-48px)] sm:rounded-[20px] sm:shadow-dialog ${sheet ? "mt-auto mb-0 h-fit w-full rounded-t-[22px]" : "m-auto size-full"} ${className}`}
    >
      <div className="flex h-full max-h-dvh flex-col sm:h-auto sm:max-h-[calc(100dvh-48px)]">{children}</div>
    </dialog>
  );
}

type HeaderProps = { id: string; title: string; sheet?: boolean; locked?: boolean; onClose: () => void };

export function DialogHeader({ id, title, sheet, locked, onClose }: HeaderProps) {
  return (
    <>
      {sheet && <div aria-hidden="true" className="mx-auto mt-[11.5px] h-[5px] w-[38px] shrink-0 rounded-[3px] bg-line sm:hidden" />}
      <div
        className={`flex shrink-0 items-center justify-between gap-3 sm:h-auto sm:px-[31px] sm:pt-7 ${sheet ? "px-4 pt-[17.5px]" : "h-14 pr-2.5 pl-5"}`}
      >
        <h2 id={id} className={`min-w-0 font-bold break-words sm:text-notice ${sheet ? "text-notice" : "text-panel"}`}>
          {title}
        </h2>
        <button
          type="button"
          aria-label="닫기"
          disabled={locked}
          onClick={onClose}
          className={`flex shrink-0 cursor-pointer items-center justify-center rounded-[10px] enabled:hover:bg-line focus-visible:outline-2 focus-visible:outline-navy disabled:cursor-default disabled:opacity-40 sm:size-[35px] sm:bg-tile ${sheet ? "size-[35px] bg-tile" : "size-11"}`}
        >
          <Image src="/images/icons/close.svg" alt="" width={18} height={18} />
        </button>
      </div>
    </>
  );
}
