"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, TextField, WarningBox } from "@/shared/ui";
import { deleteRoom } from "../api/delete-room";

type Props = {
  room: { id: number; name: string };
  /** 나를 뺀 일행의 수 */
  others: number;
  /** 회의실 이름이 그사이 바뀌었을 수 있다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onClose: () => void;
};

const WARNINGS = {
  renamed: { title: "회의실 이름이 바뀌었어요", detail: "칸을 비우면 새 이름이 보여요. 똑같이 적어 주세요." },
  failed: { title: "회의실을 삭제하지 못했어요", detail: "인터넷 연결을 확인하고 다시 눌러 주세요." },
};

/** 회의실을 삭제할지 묻는 창 (F-ROOM-04). 이름을 똑같이 적어야 지울 수 있고, 지우면 내 회의실 목록으로 간다. */
export function DeleteRoomDialog({ room, others, onChanged, onClose }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<keyof typeof WARNINGS>();
  const [oldName] = useState(room.name); // 창을 열 때의 이름
  const warning = typed === oldName && typed !== room.name ? "renamed" : problem;

  useEffect(() => input.current?.focus(), []); // 그냥 두면 닫기 버튼에 초점이 간다

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || typed !== room.name) return;
    setSending(true);
    setProblem(undefined);
    try {
      await deleteRoom(room.id, { name: typed });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : "";
      // 다른 창에서 이미 지웠으면 지운 것과 같다
      if (code !== "NOT_FOUND") {
        setSending(false);
        setProblem(code === "INVALID_INPUT" ? "renamed" : "failed");
        if (code === "INVALID_INPUT") onChanged();
        return;
      }
    }
    router.replace("/rooms");
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="delete-room-title" sheet className="bg-white sm:w-[480px]">
      <DialogHeader id="delete-room-title" title="회의실을 삭제할까요?" sheet locked={sending} onClose={onClose} />
      <form
        noValidate
        onSubmit={submit}
        className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]"
      >
        <p className="text-body break-keep text-ink-soft">
          일정과 후보지, 메모가 모두 지워지고 되돌릴 수 없어요.
          {others > 0 && ` 일행 ${others}명도 더는 볼 수 없어요.`}
        </p>
        {warning && <WarningBox {...WARNINGS[warning]} />}
        <TextField
          ref={input}
          name="delete-room-name"
          label="확인하려면 회의실 이름을 똑같이 적어 주세요"
          placeholder={room.name}
          autoComplete="off"
          readOnly={sending}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setProblem(undefined);
          }}
        />
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onClose} className="h-[52px] flex-1 sm:h-[50px]">
            그만두기
          </PrimaryButton>
          <PrimaryButton type="submit" disabled={sending || typed !== room.name} className="h-[52px] flex-1 enabled:bg-danger sm:h-[50px]">
            {sending ? "삭제하는 중…" : "삭제하기"}
          </PrimaryButton>
        </div>
      </form>
    </Dialog>
  );
}
