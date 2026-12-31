"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { checkRoom, JourneyPicker, type Journey, type RoomState } from "@/entities/room";
import { textLength, tripText, useAutoSave, type SaveStatus } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, SaveSign, TextArea, TextField, WarningBox, type ToastContent } from "@/shared/ui";
import { editRoom } from "../api/edit-room";

type Texts = { name: string; description: string };
type Values = Texts & Journey;

const errorsOf = ({ name, description }: Texts) => checkRoom({ name, description, startDate: null, endDate: null });

type Props = {
  /** 회의실 상태의 버전 */
  version: number;
  room: RoomState["room"];
  onStatus: (status: SaveStatus) => void;
  onToast: (toast?: ToastContent) => void;
  /** 저장했거나 저장하지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onPeriod: () => void;
  /** 있으면 「회의실 삭제」가 보인다. 방장만 할 수 있다. */
  onDelete?: () => void;
  onClose: () => void;
};

/** 회의실 설정(S-07). 이름과 설명, 가는 길은 적거나 고르는 대로 저장하고, 날짜는 다른 창에서 바꾼다. 열려 있는 동안에만 그린다. */
export function RoomSettingsDialog({ version, room, onStatus, onToast, onChanged, onPeriod, onDelete, onClose }: Props) {
  const nameInput = useRef<HTMLInputElement>(null);
  const gone = useRef(false);
  const [closing, setClosing] = useState(false); // 닫으려고 저장이 끝나기를 기다리는 중
  const { values, status, failed, change, typingIn, flush, retry, stop } = useAutoSave<Values>({
    saved: {
      name: room.name,
      description: room.description ?? "",
      departure: room.departure,
      destination: room.destination,
      transport: room.transport,
    },
    version,
    canSave: (name, value) =>
      (name !== "name" && name !== "description") || !errorsOf({ name: "이름", description: "", [name]: value })[name],
    async save({ name, description, ...journey }) {
      try {
        const changes = {
          ...journey,
          ...(name !== undefined && { name: name.trim() }),
          ...(description !== undefined && { description: description.trim() || null }),
        };
        return (await editRoom(room.id, changes)).version;
      } catch (error) {
        if (gone.current) onToast({ text: "회의실 설정을 저장하지 못했어요" });
        throw error;
      } finally {
        onChanged(); // 실패했을 때도 받는다. 그사이 권한이 바뀌었을 수 있다
      }
    },
  });
  const errors = errorsOf(values);
  const wrong = errors.name !== undefined || errors.description !== undefined;
  const explain = (error?: string) => error && `${error} 지금 닫으면 고치기 전으로 돌아가요.`;

  useEffect(() => {
    onStatus(status);
    return () => onStatus("idle");
  }, [status, onStatus]);

  useEffect(() => {
    gone.current = false;
    nameInput.current?.focus(); // 그냥 두면 닫기 버튼에 초점이 간다
    return () => {
      gone.current = true;
    };
  }, []);

  /** 저장을 마치고 `next`로 간다. 저장하지 못했으면 한 번 알리고, 그래도 닫으면 고치기 전으로 돌린다. */
  async function leave(next: () => void) {
    if (closing) return next(); // 오래 걸려서 또 눌렀다. 저장은 이어서 한다
    if (!failed) {
      setClosing(true);
      const done = await flush();
      if (gone.current) return;
      setClosing(false);
      if (done) return next();
      if (!wrong) return;
    }
    stop();
    onToast({ text: "저장하지 못한 것은 고치기 전으로 돌렸어요" });
    next();
  }

  const close = () => leave(onClose);
  const [when, stay] = tripText(room).split(" · ");

  return (
    <Dialog
      onClose={close}
      locked={status === "saving" || status === "failed"}
      onBlocked={close}
      labelledBy="settings-title"
      className="bg-white sm:w-[500px]"
    >
      <DialogHeader id="settings-title" title="회의실 설정" onClose={close} />
      <div className="flex min-h-0 flex-col gap-[18px] overflow-y-auto px-5 pt-2 pb-5 sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <TextField
          ref={nameInput}
          name="room-name"
          label="회의실 이름"
          autoComplete="off"
          value={values.name}
          error={explain(errors.name)}
          onChange={(event) => change("name", event.target.value)}
          {...typingIn("name")}
        />
        <TextArea
          name="room-description"
          label="설명"
          placeholder="함께 볼 내용을 적어 주세요."
          value={values.description}
          error={explain(errors.description)}
          hint={status === "saving" || status === "saved" ? <SaveSign status={status} /> : !failed && "적는 대로 저장돼요."}
          aside={`${textLength(values.description)} / 200`}
          onChange={(event) => change("description", event.target.value)}
          {...typingIn("description")}
          style={{ height: 96 }}
        />
        <JourneyPicker
          journey={values}
          onChange={(changed) => {
            for (const name of Object.keys(changed) as (keyof Journey)[]) change(name, changed[name] ?? null);
          }}
        />
        {failed && (
          <>
            <WarningBox title="저장하지 못했어요" detail="적은 내용은 그대로 있어요. 닫으면 고치기 전으로 돌아가요." />
            <PrimaryButton icon="refresh" onClick={retry} className="h-[52px] w-full sm:h-[50px]">
              다시 저장하기
            </PrimaryButton>
          </>
        )}
        {/* 좁은 화면에서는 칸 전체를, 넓은 화면에서는 오른쪽 버튼을 누른다 */}
        <section aria-labelledby="period-row" className="relative flex shrink-0 flex-col gap-1.5 sm:gap-0.5">
          <h3 id="period-row" className="text-label font-bold">
            여행 날짜
          </h3>
          <div className="flex h-[50px] items-center gap-2 rounded-xl border border-line px-[15px] max-sm:relative sm:h-auto sm:border-0 sm:p-0">
            <Image src="/images/icons/calendar.svg" alt="" width={18} height={18} className="sm:hidden" />
            <p className="min-w-0 flex-1 truncate text-body sm:text-label sm:text-ink-soft">
              {when}
              {stay && <span className="max-sm:hidden"> · {stay}</span>}
            </p>
            <button
              type="button"
              aria-label={stay ? "여행 날짜 바꾸기" : "여행 날짜 정하기"}
              disabled={wrong || failed}
              onClick={() => leave(onPeriod)}
              className="shrink-0 cursor-pointer rounded-xl disabled:cursor-default disabled:text-ink-faint text-label font-bold text-navy focus-visible:outline-2 focus-visible:outline-navy max-sm:after:absolute max-sm:after:inset-0 sm:absolute sm:top-[3px] sm:right-0 sm:h-10 sm:border sm:border-line sm:bg-white sm:px-[18px] sm:text-body sm:enabled:text-ink sm:enabled:hover:bg-tile"
            >
              {stay ? "바꾸기" : "정하기"}
            </button>
          </div>
        </section>
        {onDelete && (
          <section
            aria-labelledby="delete-row"
            className="flex shrink-0 items-center justify-between gap-2.5 border-line sm:border-t sm:pt-[18px]"
          >
            <div className="flex min-w-0 flex-col gap-px sm:gap-0.5">
              <h3 id="delete-row" className="text-body font-bold sm:text-label">
                회의실 삭제
              </h3>
              <p className="text-caption break-keep text-ink-soft">
                방장만 할 수 있어요.<span className="max-sm:hidden"> 일행의 목록에서도 사라져요.</span>
              </p>
            </div>
            <PrimaryButton
              tone="danger"
              aria-label="회의실 삭제하기"
              disabled={wrong || failed}
              onClick={() => leave(onDelete)}
              className="h-[46px] sm:h-10"
            >
              삭제하기
            </PrimaryButton>
          </section>
        )}
      </div>
    </Dialog>
  );
}
