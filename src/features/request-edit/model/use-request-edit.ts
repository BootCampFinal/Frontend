import { useState } from "react";
import { ApiError } from "@/shared/api";
import type { ToastContent } from "@/shared/ui";
import { requestEdit } from "../api/request-edit";

type Options = {
  roomId: number;
  editable: boolean;
  mine?: { id: number; status: string } | null;
  owner?: string;
  onToast: (toast?: ToastContent) => void;
};

/**
 * 뷰어가 방장에게 편집 권한을 요청한다 (F-MEMBER-02). 고칠 수 있게 되면 알린다.
 *
 * 기다리는 중인지, 거절됐는지는 `mine`(API-11의 `myEditRequest`)으로 안다. 그래서 새로 고쳐도 같다.
 * `sent`는 요청을 보낸 뒤 그 값이 오기 전까지만 쓴다. 거절 알림은 열어 둔 화면에서 기다리던 요청이 거절될 때만 띄운다.
 */
export function useRequestEdit({ roomId, editable, mine, owner, onToast }: Options) {
  const [sent, setSent] = useState(false);
  const answer = mine ? `${mine.id}:${mine.status}` : "";
  const [lastAnswer, setLastAnswer] = useState(answer);
  const [sending, setSending] = useState(false);
  const [couldEdit, setCouldEdit] = useState(editable);

  if (answer !== lastAnswer) {
    setLastAnswer(answer);
    setSent(false);
    // 편집자가 됐다가 뷰어로 돌아오면 예전에 거절된 요청이 다시 온다
    const waited = sent || lastAnswer === `${mine?.id}:PENDING`;
    if (waited && mine?.status === "REJECTED") onToast({ icon: "info-white", text: "편집 권한 요청이 거절됐어요", action: { label: "다시 요청", onClick: send, wideOnly: true } });
  }

  if (editable !== couldEdit) {
    setCouldEdit(editable);
    setSent(false);
    if (editable) onToast({ icon: "check-white", text: "이제 함께 고칠 수 있어요" });
  }

  async function send() {
    setSending(true);
    onToast(undefined);
    try {
      await requestEdit(roomId);
      setSent(true);
      onToast({ icon: "check-white", text: `편집 권한을 요청했어요. ${owner} 님이 답하면 알려 드릴게요` });
    } catch (error) {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        setSent(true);
        onToast({ text: "방장의 답을 기다리고 있습니다" });
      } else {
        onToast({ text: "편집 권한을 요청하지 못했어요", onRetry: send });
      }
    }
    setSending(false);
  }

  const waiting = sent || mine?.status === "PENDING";
  const rejected = !waiting && mine?.status === "REJECTED";

  return { waiting, rejected, sending, send };
}
