"use client";

import { useDraggable } from "@dnd-kit/core";
import Image from "next/image";
import type { DragEvent, MouseEvent, TouchEvent } from "react";

/** 손잡이를 누르는 자리. 카드의 왼쪽 여백과 위아래를 다 쓴다. */
export const GRIP = "-my-3 -ml-2 flex shrink-0 touch-none items-center self-stretch pl-2 lg:cursor-grab";

export const GripIcon = ({ navy = false }: { navy?: boolean }) => (
  <Image src={`/images/icons/${navy ? "grip-navy" : "grip"}.svg`} alt="" width={16} height={16} className="shrink-0" />
);

/**
 * 카드를 끌 수 있게 한다. `card`는 카드에, `grip`은 손잡이에 넣는다.
 * 마우스로는 카드 어디든 잡고, 손가락으로는 손잡이만 잡는다. 화면을 내리다가 카드가 끌리면 안 된다.
 */
export function useGrab(id: string, data: Record<string, unknown>, disabled: boolean) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id, data, disabled });
  const card = {
    ref: setNodeRef,
    onMouseDown: (event: MouseEvent) => {
      // 카드의 메뉴를 누른 것은 끄는 것이 아니다
      if (!(event.target as Element).closest("[aria-haspopup], dialog")) listeners?.onMouseDown?.(event);
    },
    onDragStart: (event: DragEvent) => event.preventDefault(), // 태그 그림만 따로 끌리지 않게 한다
  };
  return { card, grip: { onTouchStart: (event: TouchEvent) => listeners?.onTouchStart?.(event) }, isDragging };
}
