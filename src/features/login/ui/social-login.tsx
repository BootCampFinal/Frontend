"use client";

import Image from "next/image";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { rememberReturn } from "../model/return-memory";

const SERVICES = [
  { id: "kakao", name: "카카오", look: "bg-[#fee500] text-[#191919] hover:brightness-95" },
  { id: "google", name: "구글", look: "border border-line bg-white hover:bg-tile" },
];

type Props = {
  /** 로그인한 뒤 갈 주소. */
  returnTo: string;
  /** 버튼 아래에 놓을 다른 로그인 방법. 카카오나 구글로 옮겨 가는 동안에는 흐려지고 누를 수 없다. */
  children: ReactNode;
};

/** 카카오와 구글 버튼. 서버를 호출하지 않고 그 주소로 화면을 옮긴다 (API-04). */
export function SocialLogin({ returnTo, children }: Props) {
  const [leaving, setLeaving] = useState<string>();

  useEffect(() => {
    // 카카오 화면에서 「뒤로」를 누르면 떠나던 모습 그대로 다시 보일 수 있다
    const back = () => setLeaving(undefined);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  function leave(event: MouseEvent, id: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // 새 탭이나 새 창으로 여는 것은 이 화면이 떠나지 않는다
    if (leaving) return event.preventDefault();
    rememberReturn(returnTo);
    setLeaving(id);
  }

  return (
    <>
      <div className="flex w-full flex-col gap-2.5">
        {SERVICES.map(({ id, name, look }) => (
          <a
            key={id}
            href={`/oauth2/authorization/${id}`}
            onClick={(event) => leave(event, id)}
            inert={!!leaving && leaving !== id}
            className={`flex h-[52px] w-full items-center justify-center gap-[9px] rounded-xl text-body font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy inert:opacity-40 ${look}`}
          >
            <Image src={`/images/icons/${id}.svg`} alt="" width={20} height={20} />
            <span aria-live="polite">{leaving === id ? `${name}로 이동하는 중…` : `${name}로 시작하기`}</span>
          </a>
        ))}
      </div>
      <div inert={!!leaving} className="w-full transition-opacity inert:opacity-40">
        {children}
      </div>
    </>
  );
}
