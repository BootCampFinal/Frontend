"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { checkNickname, NICKNAME_RULE, type Me } from "@/entities/user";
import { ApiError } from "@/shared/api";
import { withDirection } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton, TextField, WarningBox, type ToastContent } from "@/shared/ui";
import { changeNickname } from "../api/change-nickname";

type Props = {
  /** 지금 닉네임 */
  nickname: string;
  onClose: () => void;
  /** 바꿨다. 창은 부른 쪽에서 닫고 알림을 띄운다. */
  onChanged: (me: Me, notice: ToastContent) => void;
};

/** 닉네임을 바꾸는 창 (F-AUTH-03). 열려 있는 동안에만 그린다. */
export function NicknameDialog({ nickname, onClose, onChanged }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(nickname);
  const [error, setError] = useState<string>();
  const [step, setStep] = useState<"writing" | "sending" | "failed">("writing");
  const sending = step === "sending";

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []); // 그냥 두면 닫기 버튼에 초점이 간다

  function refuse(reason: string) {
    setStep("writing");
    setError(reason);
    input.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const wrong = checkNickname(name);
    if (wrong) return refuse(wrong);
    if (name.trim() === nickname) return onClose();
    setStep("sending");
    try {
      const me = await changeNickname(name.trim());
      onChanged(me, { icon: "pencil-white", text: `닉네임을 ${withDirection(`‘${me.nickname}’`)} 바꿨어요` });
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_INPUT") return refuse(NICKNAME_RULE);
      setStep("failed");
    }
  }

  return (
    <Dialog onClose={onClose} locked={sending} labelledBy="nickname-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="nickname-title" title="닉네임 바꾸기" sheet locked={sending} onClose={onClose} />
      {/* 인터넷이 끊긴 뒤에는 받을 수 없으므로 실패를 알릴 그림을 미리 받아 둔다 */}
      <Image src="/images/icons/warning.svg" alt="" width={18} height={18} loading="eager" className="hidden" />
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-[18px] overflow-y-auto px-4 pt-4 pb-[38px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]"
      >
        <TextField
          ref={input}
          name="nickname"
          label="닉네임"
          autoComplete="nickname"
          hint="2자에서 10자까지 돼요. 모든 회의실에서 새 이름으로 보여요."
          readOnly={sending}
          value={name}
          error={error}
          onChange={(event) => {
            setName(event.target.value);
            setError(undefined);
          }}
        />
        {step === "failed" && <WarningBox title="닉네임을 바꾸지 못했어요" detail="적은 닉네임은 그대로 있어요. 다시 눌러 주세요." />}
        <PrimaryButton type="submit" disabled={sending} className="h-[52px] w-full">
          {sending ? "바꾸는 중…" : "바꾸기"}
        </PrimaryButton>
      </form>
    </Dialog>
  );
}
