"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { entryPath, safeReturnTo, useForm } from "@/shared/lib";
import { FormMessage, TextField, WarningBox } from "@/shared/ui";
import { login } from "../api/login";
import { checkLogin } from "../model/check-login";
import { explainLoginFailure } from "../model/explain-login-failure";
import { explainSocialFailure } from "../model/explain-social-failure";
import { forgetReturn } from "../model/return-memory";
import { SocialLogin } from "./social-login";

/** socialError는 카카오나 구글 로그인에 실패하고 돌아왔을 때 주소에 붙어 온 이유다. */
export function LoginForm({ next, socialError }: { next?: string; socialError?: string }) {
  const router = useRouter();
  const returnTo = safeReturnTo(next);
  const [triedEmail, setTriedEmail] = useState(false);
  const { field, submit, sending, message } = useForm(
    { email: "", password: "" },
    checkLogin,
    async (values) => {
      await login({ email: values.email.trim(), password: values.password });
      router.replace(returnTo);
      forgetReturn();
    },
    explainLoginFailure,
  );

  return (
    <div className="w-full max-w-[408px]">
      <Image src="/images/logo.svg" alt="미정" width={123} height={46} className="mt-1 ml-1.5" />
      <h1 className="mt-[30px] text-title font-bold break-keep text-ink-strong">여행 계획, 모여서 정해요</h1>
      <p className="mt-2 text-body text-ink-soft">링크 하나로 모여 같은 지도에서 함께 짜요.</p>

      <div className="mt-8 flex flex-col">
        {/* 이메일로 해 보기 시작하면 지난 실패는 지운다 */}
        {socialError && !triedEmail && (
          <div className="mb-4">
            <WarningBox {...explainSocialFailure(socialError)} />
          </div>
        )}
        <SocialLogin returnTo={returnTo}>
          <p className="my-5 flex items-center gap-3 text-caption text-ink-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            또는
          </p>
          <form
            noValidate
            onSubmit={(event) => {
              setTriedEmail(true);
              submit(event);
            }}
            className="flex flex-col gap-3.5"
          >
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
        </SocialLogin>
      </div>
    </div>
  );
}
