"use client";

import { useSyncExternalStore } from "react";
import { SkipIfLoggedIn } from "@/entities/user";
import { forgetReturn, LoginForm, recallReturn } from "@/features/login";

const never = () => () => {};

/** 카카오나 구글에서 돌아오면 주소에 next가 없어서, 떠나기 전에 적어 둔 주소를 쓴다. */
export function LoginEntry({ next, error }: { next?: string; error?: string }) {
  const remembered = useSyncExternalStore(never, recallReturn, () => undefined);
  const returnTo = next ?? remembered;

  return (
    <>
      <SkipIfLoggedIn next={returnTo} onSkip={forgetReturn} />
      <LoginForm next={returnTo} socialError={error} />
    </>
  );
}
