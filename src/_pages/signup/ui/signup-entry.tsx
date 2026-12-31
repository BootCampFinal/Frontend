"use client";

import { SkipIfLoggedIn } from "@/entities/user";
import { forgetReturn } from "@/features/login";
import { SignupForm } from "@/features/signup";

/** 카카오나 구글 로그인에 실패하고 이메일로 가입한 사람도 적어 둔 주소를 지운다. 남겨 두면 다음에 로그인하는 사람이 그 초대로 간다. */
export function SignupEntry({ next }: { next?: string }) {
  return (
    <>
      <SkipIfLoggedIn next={next} onSkip={forgetReturn} />
      <SignupForm next={next} onSignup={forgetReturn} />
    </>
  );
}
