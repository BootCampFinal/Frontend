"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { entryPath, safeReturnTo, useForm } from "@/shared/lib";
import { FormMessage, TextField } from "@/shared/ui";
import { signup } from "../api/signup";
import { checkSignup } from "../model/check-signup";
import { explainSignupFailure } from "../model/explain-signup-failure";

const empty = { email: "", password: "", passwordAgain: "", nickname: "" };

/** onSignup은 가입을 마쳤을 때 불린다. */
export function SignupForm({ next, onSignup }: { next?: string; onSignup?: () => void }) {
  const router = useRouter();
  const returnTo = safeReturnTo(next);
  const { values, field, submit, sending, message } = useForm(
    empty,
    checkSignup,
    async ({ email, password, nickname }) => {
      await signup({ email: email.trim(), password, nickname: nickname.trim() });
      router.replace(returnTo);
      onSignup?.();
    },
    explainSignupFailure,
  );
  const filled = Object.values(values).every((value) => value.trim());

  return (
    <div className="w-full max-w-[408px]">
      <Image src="/images/logo.svg" alt="미정" width={100} height={38} className="mt-[3px] ml-[5px]" />
      <h1 className="mt-[23px] text-title font-bold text-ink-strong">이메일로 가입하기</h1>
      <p className="mt-1.5 text-body text-ink-soft">가입하면 바로 로그인돼요.</p>

      <form noValidate onSubmit={submit} className="mt-5 flex flex-col gap-3">
        <TextField label="이메일" type="email" autoComplete="email" placeholder="example@email.com" {...field("email")} />
        <TextField label="비밀번호" type="password" autoComplete="new-password" placeholder="8자 이상" {...field("password")} />
        <TextField
          label="비밀번호 한 번 더"
          type="password"
          autoComplete="new-password"
          placeholder="똑같이 적어 주세요"
          {...field("passwordAgain")}
        />
        <TextField
          label="닉네임"
          autoComplete="nickname"
          placeholder="2~10자"
          hint="일행에게 보이는 이름이에요. 나중에 바꿀 수 있어요."
          {...field("nickname")}
        />
        <FormMessage>{message}</FormMessage>
        <button
          disabled={!filled || sending}
          className="mt-0.5 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-navy text-body font-bold text-white transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-default disabled:bg-line disabled:text-ink-faint disabled:brightness-100"
        >
          {sending ? "가입하는 중…" : "가입하고 시작하기"}
        </button>
      </form>

      <p className="mt-[11px] flex justify-center gap-1.5 text-label text-ink-soft">
        이미 가입했나요?
        <Link href={entryPath("/login", returnTo)} className="font-bold text-navy hover:underline">
          로그인
        </Link>
      </p>
    </div>
  );
}
