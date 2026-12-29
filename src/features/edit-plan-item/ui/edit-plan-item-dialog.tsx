"use client";

import { useEffect, useRef, useState } from "react";
import type { PlanItem } from "@/entities/plan-item";
import { textLength, useAutoSave, type SaveStatus } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, SaveSign, TextArea, WarningBox } from "@/shared/ui";
import { editPlanItem } from "../api/edit-plan-item";
import { GoneDialog } from "./gone-dialog";
import { LeaveDialog } from "./leave-dialog";
import { TimePicker } from "./time-picker";

const MEMO_MAX = 500;

type Notes = { startTime: string | null; memo: string };

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  item: PlanItem;
  /** 장소 이름 */
  name: string;
  /** 「1일차 · 1월 22일 금」 */
  when: string;
  /** 고치는 사이 다른 사람이 일정에서 뺐다. */
  gone: boolean;
  onStatus: (status: SaveStatus) => void;
  /** 저장했거나 저장하지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onRemove: () => void;
  onClose: () => void;
};

/** 일정에 담은 곳의 시각과 메모를 적는 창. 적는 대로 저장한다. 열려 있는 동안에만 그리고, 항목마다 `key`를 다르게 준다. */
export function EditPlanItemDialog({ roomId, version, item, name, when, gone, onStatus, onChanged, onRemove, onClose }: Props) {
  const time = useRef<HTMLButtonElement>(null);
  const memo = useRef<HTMLTextAreaElement>(null);
  const [asking, setAsking] = useState<boolean>(); // 저장하지 못했는데 닫을지. 물어본 뒤에는 false다
  const [closing, setClosing] = useState(false); // 닫으려고 저장이 끝나기를 기다리는 중
  const { values, edits, status, failed, change, typingIn, flush, retry, stop } = useAutoSave<Notes>({
    saved: { startTime: item.startTime, memo: item.memo ?? "" },
    version,
    canSave: (name, value) => name !== "memo" || textLength(value ?? "") <= MEMO_MAX,
    async save({ memo, ...changes }) {
      try {
        return (await editPlanItem(roomId, item.id, memo === undefined ? changes : { ...changes, memo: memo || null })).version;
      } finally {
        onChanged(); // 실패했을 때도 받는다. 그사이 빠졌거나 권한이 바뀌었을 수 있다
      }
    },
  });
  const length = textLength(values.memo);
  const over = length - MEMO_MAX;

  useEffect(() => {
    onStatus(status);
    return () => onStatus("idle");
  }, [status, onStatus]);

  useEffect(() => {
    if (gone) stop();
  }, [gone, stop]);

  // 그냥 두면 닫기 버튼에 초점이 간다
  useEffect(() => {
    if (asking === undefined) time.current?.focus();
    if (asking === false) {
      memo.current?.focus();
      memo.current?.setSelectionRange(-1, -1); // 맨 끝에서 이어 적는다
    }
  }, [asking]);

  if (gone) return <GoneDialog name={name} memo={edits.memo?.value} onClose={onClose} />;

  if (asking) {
    return (
      <LeaveDialog
        onStay={() => setAsking(false)}
        onLeave={() => {
          stop();
          onClose();
        }}
      />
    );
  }

  /** 저장을 마치고 닫는다. 저장하지 못했거나 오래 걸리면 묻는다. */
  async function tryClose() {
    if (closing || status === "failed") return setAsking(true);
    setClosing(true);
    const done = await flush();
    setClosing(false);
    if (done) onClose();
  }

  return (
    <Dialog
      onClose={tryClose}
      locked={status === "saving" || status === "failed"}
      onBlocked={tryClose}
      labelledBy="notes-title"
      sheet
      className="bg-white sm:w-[500px]"
    >
      <DialogHeader id="notes-title" title={name} sheet onClose={tryClose} />
      <div className="flex min-h-0 flex-col gap-[18px] overflow-y-auto px-4 pt-1 pb-[38px] sm:px-[31px] sm:pb-[31px]">
        <p className="text-label text-ink-soft">{when}</p>
        <TimePicker ref={time} value={values.startTime} onChange={(value) => change("startTime", value)} />
        <TextArea
          ref={memo}
          name="memo"
          label="메모"
          placeholder="준비물이나 알아 둘 것을 적어 주세요"
          value={values.memo}
          onChange={(event) => change("memo", event.target.value)}
          {...typingIn("memo")}
          hint={status === "saving" || status === "saved" ? <SaveSign status={status} /> : !failed && "적는 대로 저장돼요."}
          error={over > 0 ? `${MEMO_MAX}자까지 적을 수 있어요. ${over}자만 줄여 주세요.` : undefined}
          aside={`${length} / ${MEMO_MAX}`}
          style={{ height: over > 0 ? 100 : 92 }}
        />
        {failed && <WarningBox title="저장하지 못했어요" detail="적은 내용은 그대로 있어요. 다시 눌러 주세요." />}
        <div className="flex gap-[9px]">
          <PrimaryButton tone="danger" icon="trash" onClick={onRemove} className="h-[50px]">
            일정에서 빼기
          </PrimaryButton>
          {failed ? (
            <PrimaryButton icon="refresh" onClick={retry} className="h-[50px] min-w-0 flex-1">
              다시 저장하기
            </PrimaryButton>
          ) : (
            <PrimaryButton disabled={closing} onClick={tryClose} className="h-[50px] min-w-0 flex-1">
              다 했어요
            </PrimaryButton>
          )}
        </div>
      </div>
    </Dialog>
  );
}
