import { useCallback, useState } from "react";
import { ApiError } from "@/shared/api";
import type { ToastContent, UndoContent } from "@/shared/ui";
import { undoDeletion } from "../api/undo-deletion";

/**
 * 회의실의 알림을 모두 맡는다. 알림에 `undoId`가 있으면 따로 쌓아 두고 「되돌리기」를 붙인다 (F-SYNC-04).
 * 내가 지운 것만 `undoId`를 받으므로 다른 사람이 지운 것에는 뜨지 않는다.
 */
export function useUndo({ roomId, onChanged }: { roomId: number; onChanged: () => void }) {
  const [toast, setToast] = useState<ToastContent>();
  const [undos, setUndos] = useState<UndoContent[]>([]);
  const [running, setRunning] = useState(0);

  const onToast = useCallback((content?: ToastContent) => {
    const { text, icon, undoId } = content ?? {};
    if (text && undoId !== undefined) setUndos((list) => [...list, { undoId, text, icon }]);
    else setToast(content);
  }, []);
  const onUndoEnd = useCallback((undoId: number) => setUndos((list) => list.filter((each) => each.undoId !== undoId)), []);

  /** 누르는 즉시 알림을 치우므로 요청은 한 번만 간다. 돌아온 것은 회의실 상태를 다시 받아 보인다. */
  async function onUndo(undoId: number) {
    onUndoEnd(undoId);
    setToast(undefined);
    setRunning((count) => count + 1);
    try {
      await undoDeletion(roomId, undoId);
    } catch (error) {
      // 되돌릴 수 없는 까닭은 서버만 안다. 그 밖에는 다시 해 볼 수 있다
      if (error instanceof ApiError && error.code === "CONFLICT") setToast({ icon: "warning-white", text: error.message });
      else setUndos((list) => [...list, { undoId, text: "되돌리지 못했어요", failed: true }]);
    } finally {
      setRunning((count) => count - 1);
      onChanged(); // 되돌리지 못했을 때도 받는다. 그사이 지워졌거나 권한이 바뀌었을 수 있다
    }
  }

  return { notices: { toast, onToast, undos, onUndo, onUndoEnd }, undoing: running > 0 };
}
