"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Folder } from "@/entities/place";
import { ApiError } from "@/shared/api";
import { textLength } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, TextField, WarningBox } from "@/shared/ui";
import { createFolder, renameFolder } from "../api/save-folder";

type Props = {
  roomId: number;
  /** 있으면 이름을 바꾸고, 없으면 새로 만든다. */
  folder?: Folder;
  onClose: () => void;
  onSaved: (id: number) => void;
  /** 있으면 「폴더 지우기」 버튼이 보인다. */
  onDelete?: () => void;
};

/** 폴더 이름을 적는 창. 열려 있는 동안에만 그린다. */
export function FolderDialog({ roomId, folder, onClose, onSaved, onDelete }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(folder?.name ?? "");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = folder ? "바꾸기" : "만들기";

  useEffect(() => input.current?.select(), []); // 그냥 두면 닫기 버튼에 초점이 간다

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const wanted = name.trim();
    const wrong = checkFolderName(wanted);
    setError(wrong);
    if (wrong) return input.current?.focus();
    setSending(true);
    setFailed(false);
    try {
      const { id } = folder ? await renameFolder(roomId, folder.id, wanted) : await createFolder(roomId, wanted);
      onSaved(id);
    } catch (error) {
      setSending(false);
      if (!(error instanceof ApiError && error.code === "CONFLICT")) return setFailed(true);
      setError("이미 있는 폴더예요. 다른 이름을 적어 주세요.");
      input.current?.focus();
    }
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="folder-title" sheet className="bg-white sm:w-[440px]">
      <DialogHeader id="folder-title" title={folder ? "폴더 이름 바꾸기" : "새 폴더 만들기"} sheet locked={sending} onClose={onClose} />
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-4 px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]"
      >
        {failed && <WarningBox title={folder ? "이름을 바꾸지 못했어요" : "폴더를 만들지 못했어요"} detail="적은 이름은 그대로 있어요. 다시 눌러 주세요." />}
        <TextField
          ref={input}
          name="folder"
          label="폴더 이름"
          autoComplete="off"
          value={name}
          error={error}
          onChange={(event) => {
            setName(event.target.value);
            setError(undefined);
          }}
        />
        <PrimaryButton type="submit" disabled={sending} className="h-[52px] w-full">
          {sending ? "저장하는 중…" : label}
        </PrimaryButton>
        {onDelete && (
          <PrimaryButton tone="danger" icon="trash" disabled={sending} onClick={onDelete} className="h-12 w-full">
            폴더 지우기
          </PrimaryButton>
        )}
      </form>
    </Dialog>
  );
}

/** 규칙은 Docs의 API-28을 따른다. */
function checkFolderName(name: string) {
  if (!name) return "폴더 이름을 적어 주세요.";
  if (textLength(name) > 30) return "30자까지 적을 수 있어요.";
}
