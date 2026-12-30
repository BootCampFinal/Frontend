"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TagBadge, tagIcon, type Place, type Tag } from "@/entities/place";
import { ApiError } from "@/shared/api";
import { textLength } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, TextField, WarningBox } from "@/shared/ui";
import { createTag } from "../api/save-tag";
import { DeleteTagDialog } from "./delete-tag-dialog";

type Props = {
  roomId: number;
  tags: Tag[];
  /** 고른 조건과 상관없이 모든 후보지. 태그를 단 곳을 센다. */
  places: Place[];
  /** 태그를 만들었다. 창은 부른 쪽에서 닫는다. */
  onMade: (tag: Tag, version: number) => void;
  /** 태그를 지웠다. 다른 사람이 먼저 지웠으면 버전이 없다. */
  onRemoved: (tag: Tag, version?: number) => void;
  /** 바꿨거나 바꾸지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
  onClose: () => void;
};

const MAX = 10;

/** 태그를 만들고 지우는 창 (F-PLACE-04). 열려 있는 동안에만 그린다. */
export function TagDialog({ roomId, tags, places, onMade, onRemoved, onChanged, onClose }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [step, setStep] = useState<"writing" | "sending" | "failed">("writing");
  const [askingId, setAskingId] = useState<number>();
  const sending = step === "sending";
  const over = textLength(name.trim()) - MAX;
  const tooLong = over > 0 ? `${MAX}자까지 적을 수 있어요. ${over}자만 줄여 주세요.` : undefined;
  const made = tags.filter(({ code }) => code === "CUSTOM");
  const asking = made.find(({ id }) => id === askingId);
  if (askingId && !asking) setAskingId(undefined); // 지웠거나 그사이 다른 사람이 지웠다
  const countOf = (tagId: number) => places.filter((place) => place.tagId === tagId).length;

  useEffect(() => {
    if (!asking) input.current?.focus(); // 그냥 두면 닫기 버튼에 초점이 간다
  }, [asking]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const wanted = name.trim();
    if (!wanted) setError("태그 이름을 적어 주세요.");
    if (!wanted || tooLong) return input.current?.focus();
    setStep("sending");
    try {
      const { id, version } = await createTag(roomId, wanted);
      onMade({ id, name: wanted, code: "CUSTOM" }, version);
    } catch (error) {
      const taken = error instanceof ApiError && error.code === "CONFLICT";
      setStep(taken ? "writing" : "failed");
      if (taken) {
        setError("이미 있는 태그예요. 다른 이름을 적어 주세요.");
        input.current?.focus();
      }
    }
    onChanged(); // 실패했을 때도 받는다. 다른 사람이 같은 태그를 만들었거나 권한이 바뀌었을 수 있다
  }

  if (asking) {
    return (
      <DeleteTagDialog
        roomId={roomId}
        tag={asking}
        count={countOf(asking.id)}
        onRemoved={(version) => onRemoved(asking, version)}
        onChanged={onChanged}
        onClose={() => setAskingId(undefined)}
      />
    );
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="tag-title" sheet className="bg-white sm:w-[480px]">
      <DialogHeader id="tag-title" title="태그 고치기" sheet locked={sending} onClose={onClose} />
      {/* 인터넷이 끊긴 뒤에는 받을 수 없으므로 실패를 알릴 그림을 미리 받아 둔다 */}
      <Image src="/images/icons/warning.svg" alt="" width={18} height={18} loading="eager" className="hidden" />
      <div className="flex min-h-0 flex-col gap-[18px] overflow-y-auto px-4 pt-1 pb-[38px] sm:px-[31px] sm:pb-[31px]">
        <p className="text-label text-ink-soft">만든 태그는 이 회의실에서만 써요.</p>
        <form noValidate onSubmit={submit} className="flex items-start gap-[9px]">
          <div className="min-w-0 flex-1">
            <TextField
              ref={input}
              name="tag-name"
              label="새 태그 이름"
              placeholder="예: 야경"
              autoComplete="off"
              readOnly={sending}
              value={name}
              error={tooLong ?? error}
              onChange={(event) => {
                setName(event.target.value);
                setError(undefined);
              }}
            />
          </div>
          {/* 이름표만큼 내려 입력 칸과 나란히 둔다 */}
          <PrimaryButton type="submit" disabled={sending} className="mt-[27.7px] h-[50px]">
            {sending ? "넣는 중…" : "넣기"}
          </PrimaryButton>
        </form>
        {step === "failed" && <WarningBox title="태그를 넣지 못했어요" detail="적은 이름은 그대로 있어요. 다시 눌러 주세요." />}
        <section aria-labelledby="made-tags" className={`flex flex-col ${made.length ? "" : "gap-[9px]"}`}>
          <h3 id="made-tags" className="text-label font-bold text-ink-soft">
            만든 태그
          </h3>
          {made.length === 0 && <p className="text-caption text-ink-soft">아직 만든 태그가 없어요.</p>}
          {made.length > 0 && (
            <ul>
              {made.map((tag) => (
                <li key={tag.id} className="flex h-[52px] items-center gap-2.5 border-b border-line">
                  <Image src={tagIcon(tag)} alt="" width={18} height={18} />
                  <p className="min-w-0 truncate text-body font-bold">{tag.name}</p>
                  <p className="flex-1 shrink-0 text-label text-ink-soft">{countOf(tag.id)}곳</p>
                  <button
                    type="button"
                    aria-label={`${tag.name} 태그 지우기`}
                    disabled={sending}
                    onClick={() => setAskingId(tag.id)}
                    className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[11px] enabled:hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-navy disabled:cursor-default disabled:opacity-40"
                  >
                    <Image src="/images/icons/trash.svg" alt="" width={18} height={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="first-tags" className="flex flex-col gap-[9px]">
          <h3 id="first-tags" className="text-label font-bold text-ink-soft">
            처음부터 있는 태그
          </h3>
          <div className="flex flex-wrap gap-[7px]">
            {tags.map((tag) => tag.code !== "CUSTOM" && <TagBadge key={tag.id} tag={tag} />)}
          </div>
        </section>
        <p className="text-caption text-ink-soft">만든 태그를 지우면 그 태그를 단 곳은 ‘기타’로 바뀌어요.</p>
      </div>
    </Dialog>
  );
}
