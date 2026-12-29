"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Ticket } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { PrimaryButton, TextArea, TextField } from "@/shared/ui";
import { createRoom } from "../api/create-room";
import { checkPeriod, checkRoom, isTooLong, type RoomErrors, type RoomValues } from "../model/check-room";
import { emptyRoom, useRoomDraft } from "../model/room-draft";
import { PeriodPicker } from "./period-picker";
import { WarningBox } from "./warning-box";

type Props = { onClose: () => void; onCreated: (id: number) => void };

/** 회의실 만들기(S-03). 닫았다가 다시 열어도, 만들지 못했을 때도 적은 내용은 남는다. 만드는 중에는 닫히지 않는다. */
export function CreateRoomDialog({ onClose, onCreated }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const gone = useRef(false);
  const [values, setValues] = useRoomDraft();
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refused, setRefused] = useState<RoomErrors>({});

  // 화면에서 빠지기 전에 닫아야 창을 연 버튼으로 초점이 돌아가므로 useLayoutEffect다
  useLayoutEffect(() => {
    const box = dialog.current;
    gone.current = false;
    box?.showModal();
    box?.querySelector<HTMLElement>("[name=name]")?.focus(); // 그냥 두면 닫기 버튼에 초점이 간다
    return () => {
      gone.current = true;
      box?.close();
    };
  }, []);

  const tooLong = isTooLong(values);
  const errors: RoomErrors = submitted ? { ...refused, ...checkRoom(values) } : {};
  if (tooLong) errors.period = checkPeriod(values);

  function change(changed: Partial<RoomValues>) {
    setValues({ ...values, ...changed });
    setRefused({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || tooLong) return;
    const form = event.currentTarget;
    const focusFirst = (wrong: RoomErrors) => {
      const name = (["name", "description", "period"] as const).find((key) => wrong[key]);
      if (name) form.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
      return name !== undefined;
    };

    setSubmitted(true);
    if (focusFirst(checkRoom(values))) return;
    setSending(true);
    setFailed(false);
    try {
      const { startDate, endDate } = values;
      const description = values.description.trim() || null;
      const { id } = await createRoom({ name: values.name.trim(), description, startDate, endDate });
      // 기다리는 동안 뒤로 갔으면 옮기지 않는다. 적은 내용은 비워서 같은 회의실을 또 만들지 않게 한다
      // 한계: 뒤의 목록에는 새로 고쳐야 보인다
      if (gone.current) setValues(emptyRoom);
      else onCreated(id); // 만든 회의실로 옮겨 가므로 버튼은 잠근 채로 둔다
    } catch (error) {
      const wrong = refusedFields(error);
      setRefused(wrong);
      setSending(false);
      setFailed(true);
      focusFirst(wrong);
    }
  }

  let label = failed ? "다시 시도" : "회의실 만들기";
  if (sending) label = "만드는 중…";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="create-room-title"
      onCancel={(event) => {
        if (sending) event.preventDefault(); // Esc
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        if (sending) event.currentTarget.showModal(); // 크롬은 Esc를 두 번 누르면 막아도 닫는다
        else onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && !sending) onClose(); // 창 바깥의 어두운 곳
      }}
      className="m-auto size-full max-h-none max-w-none overscroll-contain bg-white text-ink backdrop:bg-ink-strong/42 sm:h-fit sm:max-h-[calc(100dvh-48px)] sm:w-[530px] sm:rounded-[20px] sm:shadow-dialog lg:w-[900px]"
    >
      <form noValidate onSubmit={submit} className="flex h-full flex-col sm:h-auto sm:max-h-[calc(100dvh-48px)]">
        <div className="flex h-14 shrink-0 items-center justify-between pr-2.5 pl-5 sm:h-auto sm:px-[31px] sm:pt-7">
          <h2 id="create-room-title" className="text-panel font-bold sm:text-notice">
            새 회의실 만들기
          </h2>
          <button
            type="button"
            aria-label="닫기"
            disabled={sending}
            onClick={onClose}
            className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] enabled:hover:bg-line focus-visible:outline-2 focus-visible:outline-navy disabled:cursor-default disabled:opacity-40 sm:size-[35px] sm:bg-tile"
          >
            <Image src="/images/icons/close.svg" alt="" width={18} height={18} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-4 sm:px-[31px] sm:pt-5 sm:pb-5">
          {failed && (
            <WarningBox title="회의실을 만들지 못했어요" detail="적은 내용은 그대로 있어요. 다시 눌러 주세요." />
          )}
          <div className="flex flex-col gap-[18px] lg:flex-row lg:gap-8">
            <div className="flex min-w-0 flex-1 flex-col gap-[18px]">
              <TextField
                name="name"
                label="회의실 이름"
                placeholder="예: 부산 겨울 여행"
                autoComplete="off"
                value={values.name}
                error={errors.name}
                onChange={(event) => change({ name: event.target.value })}
              />
              <TextArea
                name="description"
                label="설명"
                placeholder="함께 볼 내용을 적어 주세요."
                rows={3}
                value={values.description}
                error={errors.description}
                onChange={(event) => change({ description: event.target.value })}
              />
              <p className="text-caption text-ink-soft">설명과 날짜는 나중에 정해도 돼요.</p>
            </div>
            <div className="lg:w-[392px]">
              <PeriodPicker period={values} warning={errors.period} onChange={change} />
            </div>
          </div>
          {/* 미리 보기. 위에 적은 내용과 같아서 화면 읽기 프로그램은 건너뛴다 */}
          <div aria-hidden="true" className="-mx-5 bg-page px-5 py-3 sm:mx-0 sm:rounded-2xl sm:p-4">
            <div className="mx-auto max-w-[575px]">
              <Ticket {...values} name={values.name.trim() || "회의실 이름"} myRole="OWNER" />
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-5 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:border-0 sm:px-[31px] sm:pt-0 sm:pb-[31px]">
          <PrimaryButton
            type="submit"
            icon={failed && !sending ? "refresh" : undefined}
            disabled={sending || tooLong}
            className="h-[53px] w-full"
          >
            {label}
          </PrimaryButton>
        </div>
      </form>
    </dialog>
  );
}

/** 서버가 어느 칸이 잘못됐는지 알려 주면 그 칸에 적는다. */
function refusedFields(error: unknown): RoomErrors {
  const errors: RoomErrors = {};
  if (!(error instanceof ApiError) || error.code !== "INVALID_INPUT") return errors;
  for (const { field } of error.fieldErrors) {
    if (field === "name") errors.name = "이름을 다시 확인해 주세요.";
    if (field === "description") errors.description = "설명을 다시 확인해 주세요.";
    if (field === "startDate" || field === "endDate")
      errors.period = { title: "날짜를 다시 확인해 주세요", detail: "가는 날과 돌아오는 날을 다시 골라 주세요." };
  }
  return errors;
}
