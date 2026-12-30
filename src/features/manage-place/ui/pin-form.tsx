"use client";

import { useRef, useState, type FormEvent } from "react";
import type { Tag } from "@/entities/place";
import { PrimaryButton, TextField, WarningBox } from "@/shared/ui";
import { addPin } from "../api/add-place";
import { checkDescription, checkName } from "../model/check-place";
import { TagPicker } from "./tag-picker";

type Props = {
  roomId: number;
  at: { latitude: number; longitude: number };
  tags: Tag[];
  tagId?: number;
  onTag: (tagId?: number) => void;
  onNewTag: () => void;
  onAdded: (name: string) => void;
  /** 담았거나 담지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 지도에 찍은 곳의 이름, 태그, 설명을 적어 후보지에 넣는 칸. 넣지 못해도 적은 것은 그대로 둔다. */
export function PinForm({ roomId, at: { latitude, longitude }, tags, tagId, onTag, onNewTag, onAdded, onChanged }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [checked, setChecked] = useState(false); // 넣기를 한 번 누른 뒤부터 잘못된 칸을 알린다
  const [step, setStep] = useState<"writing" | "sending" | "failed">("writing");
  const nameError = checkName(name.trim());
  const descriptionError = checkDescription(description.trim());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step === "sending") return;
    setChecked(true);
    const wrong = nameError ? "pin-name" : descriptionError && "pin-description";
    if (wrong) return form.current?.querySelector<HTMLElement>(`#${wrong}`)?.focus();
    setStep("sending");
    try {
      await addPin(roomId, { name: name.trim(), latitude, longitude, description: description.trim() || null, tagId });
      if (form.current) onAdded(name.trim()); // 넣는 사이 그만뒀으면 새로 찍는 것을 건드리지 않는다
    } catch {
      setStep("failed");
    }
    onChanged(); // 실패했을 때도 받는다. 고른 태그가 지워졌거나 권한이 바뀌었을 수 있다
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-[13px] lg:gap-3">
      {step === "failed" && <WarningBox title="후보지에 넣지 못했어요" detail="적은 내용은 그대로 있어요. 다시 눌러 주세요." />}
      <TextField
        name="pin-name"
        label="장소 이름"
        autoComplete="off"
        value={name}
        error={checked ? nameError : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <TagPicker small tags={tags} tagId={tagId} onPick={(id) => onTag(id === tagId ? undefined : id)} onNewTag={onNewTag} />
      <TextField
        name="pin-description"
        label="설명"
        placeholder="안 적어도 돼요"
        autoComplete="off"
        value={description}
        error={checked ? descriptionError : undefined}
        onChange={(event) => setDescription(event.target.value)}
      />
      <PrimaryButton type="submit" disabled={step === "sending"} className="h-13 w-full lg:h-12">
        {step === "sending" ? "넣는 중…" : "후보지에 넣기"}
      </PrimaryButton>
    </form>
  );
}
