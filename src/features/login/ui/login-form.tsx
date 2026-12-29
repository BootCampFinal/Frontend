"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { entryPath, safeReturnTo, useForm } from "@/shared/lib";
import { FormMessage, TextField } from "@/shared/ui";
import { login } from "../api/login";
import { checkLogin } from "../model/check-login";
import { explainLoginFailure } from "../model/explain-login-failure";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const returnTo = safeReturnTo(next);
  const { field, submit, sending, message } = useForm(
    { email: "", password: "" },
    checkLogin,
    async (values) => {
      await login({ email: values.email.trim(), password: values.password });
      router.replace(returnTo);
    },
    explainLoginFailure,
  );

  return (
    <div className="w-full max-w-[408px]">
      <Image src="/images/logo.svg" alt="미정" width={123} height={46} className="mt-1 ml-1.5" />
      <h1 className="mt-[30px] text-title font-bold break-keep text-ink-strong">여행 계획, 모여서 정해요</h1>
      <p className="mt-2 text-body text-ink-soft">링크 하나로 모여 같은 지도에서 함께 짜요.</p>

      <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-3.5">
        <TextField label="이메일" type="email" autoComplete="email" placeholder="example@email.com" {...field("email")} />
        <TextField label="비밀번호" type="password" autoComplete="current-password" placeholder="8자 이상" {...field("password")} />
        <FormMessage>{message}</FormMessage>
        <button
          disabled={sending}
          className="mt-1 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-navy text-body font-bold text-white transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-default disabled:bg-line disabled:text-ink-faint disabled:brightness-100"
        >
          {sending ? "로그인하는 중…" : "이메일로 로그인"}
        </button>
      </form>

      <p className="mt-4 flex justify-center gap-1.5 text-label text-ink-soft">
        처음 오셨나요?
        <Link href={entryPath("/signup", returnTo)} className="font-bold text-navy hover:underline">
          회원가입
        </Link>
      </p>
    </div>
  );
}
