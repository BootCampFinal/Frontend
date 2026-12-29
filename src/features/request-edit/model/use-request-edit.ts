import { useState } from "react";
import { ApiError } from "@/shared/api";
import type { ToastContent } from "@/shared/ui";
import { requestEdit } from "../api/request-edit";

type Options = { roomId: number; editable: boolean; owner?: string; onToast: (toast?: ToastContent) => void };

/**
 * 뷰어가 방장에게 편집 권한을 요청한다 (F-MEMBER-02). 고칠 수 있게 되면 알린다.
 *
 * 한계: 요청이 기다리는 중인지, 거절됐는지는 서버가 뷰어에게 알려 주지 않는다 (X-10).
 * 그래서 새로 고치면 `waiting`이 풀리고, 기다리는 동안에도 다시 누를 수 있다. 이미 기다리는 중이면 서버가 409로 알려 준다.
 */
export function useRequestEdit({ roomId, editable, owner, onToast }: Options) {
  const [waiting, setWaiting] = useState(false);
  const [sending, setSending] = useState(false);
  const [couldEdit, setCouldEdit] = useState(editable);

  if (editable !== couldEdit) {
    setCouldEdit(editable);
    setWaiting(false);
    if (editable) onToast({ text: "이제 함께 고칠 수 있어요" });
  }

  async function send() {
    setSending(true);
    onToast(undefined);
    try {
      await requestEdit(roomId);
      setWaiting(true);
      onToast({ text: `편집 권한을 요청했어요. ${owner} 님이 답하면 알려 드릴게요` });
    } catch (error) {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        setWaiting(true);
        onToast({ text: "방장의 답을 기다리고 있습니다" });
      } else {
        onToast({ text: "편집 권한을 요청하지 못했어요", onRetry: send });
      }
    }
    setSending(false);
  }

  return { waiting, sending, send };
}
