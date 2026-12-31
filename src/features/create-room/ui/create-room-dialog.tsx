"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  checkPeriod,
  checkRoom,
  isTooLong,
  JourneyPicker,
  PeriodPicker,
  Ticket,
  type RoomErrors,
  type RoomValues,
} from "@/entities/room";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, TextArea, TextField, WarningBox } from "@/shared/ui";
import { createRoom } from "../api/create-room";
import { emptyRoom, useRoomDraft } from "../model/room-draft";

type Props = { onClose: () => void; onCreated: (id: number) => void };

/** 회의실 만들기(S-03). 닫았다가 다시 열어도, 만들지 못했을 때도 적은 내용은 남는다. 만드는 중에는 닫히지 않는다. */
export function CreateRoomDialog({ onClose, onCreated }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const gone = useRef(false);
  const [values, setValues] = useRoomDraft();
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refused, setRefused] = useState<RoomErrors>({});

  useEffect(() => {
    gone.current = false;
    form.current?.querySelector<HTMLElement>("[name=name]")?.focus(); // 그냥 두면 닫기 버튼에 초점이 간다
    return () => {
      gone.current = true;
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
      const { id } = await createRoom({
        ...values,
        name: values.name.trim(),
        description: values.description.trim() || null,
      });
      // 기다리는 동안 뒤로 갔으면 옮기지 않는다. 보낸 내용은 비워서 같은 회의실을 또 만들지 않게 하고, 그사이 새로 적은 것은 남긴다
      // 한계: 뒤의 목록에는 새로 고쳐야 보인다
      if (gone.current) setValues((now) => (now === values ? emptyRoom : now));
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
    <Dialog onClose={onClose} locked={sending} labelledBy="create-room-title" className="bg-white sm:w-[530px] lg:w-[900px]">
      <DialogHeader id="create-room-title" title="새 회의실 만들기" locked={sending} onClose={onClose} />
      <form ref={form} noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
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
              <JourneyPicker journey={values} onChange={change} />
              <TextArea
                name="description"
                label="설명"
                placeholder="함께 볼 내용을 적어 주세요."
                rows={2}
                value={values.description}
                error={errors.description}
                onChange={(event) => change({ description: event.target.value })}
              />
              <p className="text-caption text-ink-soft">이름만 적어도 돼요. 나머지는 나중에 정해도 돼요.</p>
            </div>
            <div className="lg:w-[392px]">
              <PeriodPicker period={values} warning={errors.period} onChange={change} />
            </div>
          </div>
          {/* 미리 보기. 위에 적은 내용과 같아서 화면 읽기 프로그램은 건너뛴다 */}
          <div aria-hidden="true" className="-mx-5 bg-page px-5 py-3 sm:mx-0 sm:rounded-2xl sm:p-4">
            <div className="mx-auto max-w-[575px]">
              <Ticket {...values} name={values.name.trim() || "회의실 이름"} myRole="OWNER" memberCount={1} />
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
    </Dialog>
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
