import { useEffect, useRef, type RefObject } from "react";

/**
 * 키보드로도 사라지기 전에 누를 수 있게, 새 알림이 뜬 뒤 처음 누른 Tab은 「되돌리기」로 간다.
 * 거기서 다시 Tab을 누르거나 알림이 사라지면 있던 자리로 돌아온다.
 */
export function useTabToUndo(box: RefObject<HTMLElement | null>, newest?: number) {
  const from = useRef<Element>(null); // Tab을 누르기 전에 있던 자리
  const visited = useRef<number>(undefined);

  function goBack() {
    if (from.current instanceof HTMLElement) from.current.focus();
    from.current = null;
  }

  useEffect(() => {
    if (newest === undefined) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || event.shiftKey || document.querySelector("dialog[open]")) return;
      const button = box.current?.querySelector<HTMLElement>(`[data-undo="${newest}"] button`);
      if (from.current && document.activeElement === button) goBack();
      else if (visited.current !== newest && document.activeElement !== button) {
        visited.current = newest;
        if (!box.current?.contains(document.activeElement)) from.current = document.activeElement;
        button?.focus();
      } else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [box, newest]);

  return goBack;
}
