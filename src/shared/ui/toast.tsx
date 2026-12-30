"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { useTabToUndo } from "./use-tab-to-undo";

type Icon = "check-white" | "folder-white" | "info-white" | "minus-white" | "pencil-white" | "pin-white" | "trash-white" | "warning-white";

/**
 * `onRetry`가 있으면 실패를 알리는 것이고 「다시 하기」 버튼이 붙는다. `icon`은 글 앞에 붙는 그림이다.
 * `action`은 글 뒤에 붙는 버튼이고, `wideOnly`면 넓은 화면에만 보인다. `stays`면 저절로 사라지지 않는다. `undoId`는 지운 것을 되돌릴 때 쓰는 번호다.
 */
export type ToastContent = {
  text: string;
  icon?: Icon;
  stays?: boolean;
  onRetry?: () => void;
  action?: { label: string; onClick: () => void; wideOnly?: boolean };
  undoId?: number;
};

/** 「되돌리기」가 붙는 알림. `failed`면 되돌리지 못한 것이고 「다시 하기」가 붙는다. */
export type UndoContent = { undoId: number; text: string; icon?: Icon; failed?: boolean };

type Props = {
  toast?: ToastContent;
  /** 렌더마다 바뀌지 않는 함수여야 한다. `onUndoEnd`도 같다. */
  onToast: (toast?: ToastContent) => void;
  /** 오래된 것부터 위에서 아래로 쌓인다. */
  undos?: UndoContent[];
  onUndo?: (undoId: number) => void;
  /** 되돌릴 시간이 지났다. */
  onUndoEnd?: (undoId: number) => void;
};

/** 화면 아래에 잠깐 떴다가 사라지는 알림. 한 번에 하나만 보이고, 「되돌리기」가 붙는 것만 여러 개가 쌓인다. */
export function Toast({ toast, onToast, undos = [], onUndo, onUndoEnd }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const goBack = useTabToUndo(box, undos.at(-1)?.undoId);

  useEffect(() => {
    if (!toast || toast.stays) return;
    const timer = setTimeout(() => onToast(undefined), toast.onRetry || toast.action ? 10_000 : 3_000);
    return () => clearTimeout(timer);
  }, [toast, onToast]);

  // 화면 읽기 프로그램이 읽도록 알림이 없을 때도 자리는 그려 둔다. 쌓일 때는 새로 뜬 것만 읽는다
  return (
    <>
      {/* 인터넷이 끊긴 뒤에는 받을 수 없으므로 실패를 알릴 그림을 미리 받아 둔다 */}
      <Image src="/images/icons/warning-white.svg" alt="" width={18} height={18} loading="eager" className="hidden" />
      <div
        ref={box}
        role="status"
        aria-atomic={false}
        className={`pointer-events-none fixed inset-x-4 flex flex-col items-center gap-2 ${undos.length > 1 ? "bottom-8" : "bottom-9"}`}
      >
        {undos.length > 0 && (
          <div className="grid gap-2">
            {undos.map((undo) => (
              <UndoToast key={undo.undoId} undo={undo} onUndo={onUndo} onEnd={onUndoEnd} onLeave={goBack} />
            ))}
          </div>
        )}
        {toast?.onRetry && <ActionToast icon="warning-white" text={toast.text} action="다시 하기" onAction={toast.onRetry} />}
        {toast?.action && (
          <ActionToast
            icon={toast.icon}
            text={toast.text}
            action={toast.action.label}
            onAction={toast.action.onClick}
            wideOnly={toast.action.wideOnly}
          />
        )}
        {toast && !toast.onRetry && !toast.action && (
          <div
            className={`flex min-w-0 items-center gap-3 bg-navy py-3.5 text-white shadow-dialog ${toast.icon ? "min-h-[52px] rounded-[14px] px-[18px]" : toast.stays ? "min-h-[52px] rounded-[14px] px-5" : "rounded-xl px-5"}`}
          >
            {toast.icon && <Image src={`/images/icons/${toast.icon}.svg`} alt="" width={18} height={18} />}
            <p className="min-w-0 text-label font-bold break-words break-keep">{toast.text}</p>
          </div>
        )}
      </div>
    </>
  );
}

type UndoProps = { undo: UndoContent; onUndo: Props["onUndo"]; onEnd: Props["onUndoEnd"]; onLeave: () => void };

/** 저마다 따로 시간을 센다. */
function UndoToast({ undo, onUndo, onEnd, onLeave }: UndoProps) {
  const { undoId, text, icon, failed } = undo;
  const row = useRef<HTMLDivElement>(null);
  const leave = useEffectEvent(onLeave);

  useEffect(() => {
    const timer = setTimeout(() => onEnd?.(undoId), failed ? 10_000 : 5_000);
    return () => clearTimeout(timer);
  }, [undoId, failed, onEnd]);

  // 초점이 있던 버튼이 사라지면 있던 자리로 돌려보낸다. 화면에서 빠지기 전이어야 하므로 useLayoutEffect다
  useLayoutEffect(() => {
    const shown = row.current;
    return () => {
      if (shown?.contains(document.activeElement)) leave();
    };
  }, []);

  return (
    <div ref={row} data-undo={undoId} className="grid">
      <ActionToast
        icon={failed ? "warning-white" : icon}
        text={text}
        action={failed ? "다시 하기" : "되돌리기"}
        onAction={() => onUndo?.(undoId)}
      />
    </div>
  );
}

type ActionProps = { icon?: Icon; text: string; action: string; onAction: () => void; wideOnly?: boolean };

function ActionToast({ icon, text, action, onAction, wideOnly }: ActionProps) {
  return (
    <div
      className={`pointer-events-auto flex min-h-[52px] min-w-0 items-center gap-3 rounded-[14px] bg-navy py-2 pr-2 pl-[18px] shadow-dialog ${wideOnly ? "max-lg:pr-[18px]" : ""}`}
    >
      {icon && <Image src={`/images/icons/${icon}.svg`} alt="" width={18} height={18} />}
      <p className="min-w-0 flex-1 text-label font-bold break-words break-keep text-white">{text}</p>
      <button
        type="button"
        // 두 번 누르면 두 번째는 그 자리로 내려온 다른 알림에 닿을 수 있다
        onClick={(event) => event.detail < 2 && onAction()}
        className={`h-9 shrink-0 cursor-pointer rounded-[10px] bg-white px-3.5 text-label font-bold text-navy hover:bg-navy-soft focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-navy max-sm:h-11 ${wideOnly ? "max-lg:hidden" : ""}`}
      >
        {action}
      </button>
    </div>
  );
}
