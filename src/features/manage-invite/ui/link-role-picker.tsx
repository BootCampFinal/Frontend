"use client";

import { useState } from "react";
import type { LinkRole } from "@/entities/room";
import { WarningBox } from "@/shared/ui";
import { changeLinkRole } from "../api/change-link-role";

const CHOICES: { role: LinkRole; label: string }[] = [
  { role: "VIEWER", label: "보기만" },
  { role: "EDITOR", label: "함께 고치기" },
];

type Props = { roomId: number; first: LinkRole; onChanged: (role: LinkRole) => void };

/** 링크로 들어온 사람이 처음에 갖는 권한. 방장에게만 보인다. 이미 들어온 사람은 바뀌지 않는다. */
export function LinkRolePicker({ roomId, first, onChanged }: Props) {
  const [role, setRole] = useState(first);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function pick(next: LinkRole) {
    if (saving || next === role) return;
    setRole(next);
    setSaving(true);
    setFailed(false);
    try {
      await changeLinkRole(roomId, next);
      onChanged(next);
    } catch {
      setRole(role);
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <>
      <div className="flex shrink-0 flex-col gap-[9px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5 break-keep">
          <p id="link-role" className="text-label font-bold">
            링크로 들어온 사람은
          </p>
          <p className="text-caption text-ink-soft">처음에 어디까지 할 수 있는지 정해요.</p>
        </div>
        <div role="group" aria-labelledby="link-role" className="flex shrink-0 gap-0.5 rounded-xl bg-field p-1 sm:rounded-[11px]">
          {CHOICES.map((choice) => (
            <button
              key={choice.role}
              type="button"
              aria-pressed={choice.role === role}
              onClick={() => pick(choice.role)}
              className={`h-[42px] flex-1 cursor-pointer rounded-[9px] px-3.5 text-label whitespace-nowrap focus-visible:outline-2 focus-visible:outline-navy sm:h-[34px] sm:flex-none sm:rounded-lg ${choice.role === role ? "bg-white font-bold text-navy shadow-card" : "text-ink-soft"}`}
            >
              {choice.label}
            </button>
          ))}
        </div>
      </div>
      {failed && <WarningBox title="권한을 바꾸지 못했어요" detail="인터넷 연결을 확인하고 다시 눌러 주세요." />}
    </>
  );
}
