"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { tagIcon, type Tag } from "@/entities/place";
import { textLength } from "@/shared/lib";
import { PrimaryButton, TextField, WarningBox } from "@/shared/ui";
import { addPin } from "../api/add-place";

type Props = {
  roomId: number;
  at: { latitude: number; longitude: number };
  tags: Tag[];
  tagId?: number;
  onTag: (tagId?: number) => void;
  onAdded: (name: string) => void;
  /** 담았거나 담지 못했다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 지도에 찍은 곳의 이름, 태그, 설명을 적어 후보지에 넣는 칸. 넣지 못해도 적은 것은 그대로 둔다. */
export function PinForm({ roomId, at: { latitude, longitude }, tags, tagId, onTag, onAdded, onChanged }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [checked, setChecked] = useState(false); // 넣기를 한 번 누른 뒤부터 잘못된 칸을 알린다
  const [step, setStep] = useState<"writing" | "sending" | "failed">("writing");
  const nameError = checkName(name.trim());
  const descriptionError = tooLong(description.trim(), 500);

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
      {/* 한계: 「새 태그」는 태그 만들기 이슈(26번)에서 넣는다. */}
      <div role="group" aria-label="태그" className="flex flex-wrap gap-1.5">
        {tags.map((tag) => {
          const chosen = tag.id === tagId;
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={chosen}
              onClick={() => onTag(chosen ? undefined : tag.id)}
              className={`flex h-11 min-w-[65px] flex-1 cursor-pointer items-center justify-center gap-[5px] rounded-full border px-2.5 text-label font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:h-9 lg:min-w-0 lg:flex-none lg:px-[11px] lg:text-caption ${chosen ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-tile"}`}
            >
              <Image src={tagIcon(tag)} alt="" width={14} height={14} className={`max-lg:hidden ${chosen ? "brightness-0 invert" : ""}`} />
              {tag.name}
            </button>
          );
        })}
      </div>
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

const tooLong = (text: string, most: number) => (textLength(text) > most ? `${most}자까지 적을 수 있어요.` : undefined);

/** 규칙은 Docs의 API-23을 따른다. */
const checkName = (name: string) => (name ? tooLong(name, 100) : "장소 이름을 적어 주세요.");
