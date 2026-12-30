"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import type { Place, Tag } from "@/entities/place";
import { textLength, useAutoSave, useSafeClose, type SaveStatus } from "@/shared/lib";
import { Dialog, DialogHeader, GoneDialog, LeaveDialog, PrimaryButton, SaveSign, TextArea, TextField, WarningBox } from "@/shared/ui";
import { editPlace } from "../api/edit-place";
import { checkDescription, checkName, DESCRIPTION_MAX } from "../model/check-place";
import { TagPicker } from "./tag-picker";

type Values = { name: string; description: string; tagId: number };

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  place: Place;
  tags: Tag[];
  /** 고치는 사이 다른 사람이 지웠다. */
  gone: boolean;
  /** 「새 태그」를 누르면 이 창 대신 보일 태그 창. 만든 태그는 바로 고른다. */
  tagDialog: (on: { onPick: (tagId: number) => void; onClose: () => void }) => ReactNode;
  /** 렌더마다 바뀌지 않는 함수여야 한다. */
  onStatus: (status: SaveStatus) => void;
  /** 저장했거나 저장하지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onClose: () => void;
};

/** 후보지의 이름, 설명, 태그를 고치는 창. 적는 대로 저장한다. 열려 있는 동안에만 그리고, 후보지마다 `key`를 다르게 준다. */
export function EditPlaceDialog({ roomId, version, place, tags, gone, tagDialog, onStatus, onChanged, onClose }: Props) {
  const nameInput = useRef<HTMLInputElement>(null);
  const { values, edits, status, failed, change, typingIn, flush, retry, stop } = useAutoSave<Values>({
    saved: { name: place.name, description: place.description ?? "", tagId: place.tagId },
    version,
    canSave: (field, value) =>
      !(field === "name" ? checkName(String(value).trim()) : field === "description" && checkDescription(String(value).trim())),
    async save({ name, description, ...tag }) {
      try {
        const changes = {
          ...tag,
          ...(name !== undefined && { name: name.trim() }),
          ...(description !== undefined && { description: description.trim() || null }),
        };
        return (await editPlace(roomId, place.id, changes)).version;
      } finally {
        onChanged(); // 실패했을 때도 받는다. 그사이 지워졌거나 권한이 바뀌었을 수 있다
      }
    },
  });
  const { asking, closing, close, stay, leave } = useSafeClose({ status, flush, stop, onClose });
  // 한 번 지워지면 저장을 멈추므로, 되돌려져도 고치는 창으로 돌아가지 않는다
  const [lost, setLost] = useState(gone);
  if (gone && !lost) setLost(true);
  const [tagging, setTagging] = useState(false);
  const newTag = useRef<HTMLDivElement>(null);
  const wasTagging = useRef(false);
  const length = textLength(values.description.trim());
  const tooLong = checkDescription(values.description.trim());

  useEffect(() => {
    onStatus(status);
    return () => onStatus("idle");
  }, [status, onStatus]);

  // 저장하지 못한 태그가 지워졌으면 서버처럼 기타로 바꾼다. 그대로 두면 같이 보내는 글도 저장되지 않는다
  const tagLost = edits.tagId !== undefined && edits.tagId.savedAt === undefined && !tags.some(({ id }) => id === values.tagId);
  const pickEtc = useEffectEvent(() => {
    const etc = tags.find(({ code }) => code === "ETC");
    if (etc) change("tagId", etc.id);
  });
  useEffect(() => {
    if (tagLost) pickEtc();
  }, [tagLost]);

  useEffect(() => {
    if (lost) stop();
  }, [lost, stop]);

  useEffect(() => {
    if (tagging) wasTagging.current = true;
    if (asking || tagging) return;
    // 그냥 두면 닫기 버튼에 초점이 간다. 태그 창에서 돌아오면 눌렀던 「새 태그」로 간다
    const back = wasTagging.current && newTag.current?.querySelector<HTMLElement>("button:last-child");
    (back || nameInput.current)?.focus();
    wasTagging.current = false;
  }, [asking, tagging]);

  if (lost) {
    return (
      <GoneDialog
        title="다른 사람이 이 장소를 먼저 지웠어요"
        name={place.name}
        what="설명"
        text={edits.description?.value.trim()}
        detail="이제 후보지에 없어서 고칠 수 없어요."
        onClose={onClose}
      />
    );
  }
  if (asking) return <LeaveDialog onStay={stay} onLeave={leave} />;
  if (tagging) {
    return tagDialog({
      onPick(tagId) {
        change("tagId", tagId);
        setTagging(false);
      },
      onClose: () => setTagging(false),
    });
  }

  return (
    <Dialog
      onClose={close}
      locked={status === "saving" || status === "failed"}
      onBlocked={close}
      labelledBy="place-title"
      sheet
      className="bg-white sm:w-[500px]"
    >
      <DialogHeader id="place-title" title="후보지 고치기" sheet onClose={close} />
      {/* 인터넷이 끊긴 뒤에는 받을 수 없으므로 실패를 알릴 그림을 미리 받아 둔다 */}
      {["warning", "refresh"].map((icon) => (
        <Image key={icon} src={`/images/icons/${icon}.svg`} alt="" width={18} height={18} loading="eager" className="hidden" />
      ))}
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-[18px] pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px]">
        <TextField
          ref={nameInput}
          name="place-name"
          label="이름"
          autoComplete="off"
          value={values.name}
          hint="이름을 고치면 일정과 지도에도 같이 바뀌어요."
          error={checkName(values.name.trim())}
          onChange={(event) => change("name", event.target.value)}
          {...typingIn("name")}
        />
        <TextArea
          name="place-description"
          label="설명"
          placeholder="안 적어도 돼요"
          value={values.description}
          hint={status === "saving" || status === "saved" ? <SaveSign status={status} /> : !failed && "적는 대로 저장돼요."}
          error={tooLong && `${tooLong} ${length - DESCRIPTION_MAX}자만 줄여 주세요.`}
          aside={`${length} / ${DESCRIPTION_MAX}`}
          onChange={(event) => change("description", event.target.value)}
          {...typingIn("description")}
          style={{ height: tooLong ? 100 : 92 }}
        />
        <div ref={newTag} className="flex shrink-0 flex-col gap-2">
          <p aria-hidden="true" className="text-label font-bold">
            태그
          </p>
          <TagPicker tags={tags} tagId={values.tagId} onPick={(id) => id !== values.tagId && change("tagId", id)} onNewTag={() => setTagging(true)} />
        </div>
        {failed && <WarningBox title="저장하지 못했어요" detail="적은 내용은 그대로 있어요. 다시 눌러 주세요." />}
        {failed ? (
          <PrimaryButton icon="refresh" onClick={retry} className="h-[52px] w-full">
            다시 저장하기
          </PrimaryButton>
        ) : (
          <PrimaryButton disabled={closing} onClick={close} className="h-[52px] w-full">
            다 했어요
          </PrimaryButton>
        )}
      </div>
    </Dialog>
  );
}
