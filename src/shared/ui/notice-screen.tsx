import Image from "next/image";
import type { ReactNode } from "react";
import { PrimaryButton, PrimaryLink } from "./primary-button";

type Props = {
  art: ReactNode;
  title: ReactNode;
  description: string;
  href: string;
  action: string;
  /** 있으면 「다시 불러오기」 버튼이 이동 버튼 위에 나온다. */
  onRetry?: () => void;
};

/** 들어갈 수 없거나 불러오지 못했을 때의 안내 화면(S-09). 좁은 화면에서는 버튼이 맨 아래에 있다. */
export function NoticeScreen({ art, title, description, href, action, onRetry }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="flex h-14 shrink-0 items-center border-b border-line bg-white px-6 sm:h-[77px] sm:px-11">
        <Image src="/images/logo.svg" alt="미정" width={91} height={34} />
      </header>
      <main className="flex flex-1 flex-col items-center px-5 pb-[50px] text-center sm:justify-center sm:py-10">
        <div className="flex w-full flex-1 flex-col items-center sm:max-w-[460px] sm:flex-none sm:rounded-[20px] sm:bg-white sm:px-[34px] sm:py-9 sm:shadow-card">
          <div className="my-auto flex w-full flex-col items-center py-10 sm:my-0 sm:py-0">
            <div className="flex w-full max-w-[340px] justify-center">{art}</div>
            <div role="alert" className="mt-5 break-keep">
              <h1 className="text-notice font-bold text-ink-strong">{title}</h1>
              <p className="mt-2 text-body text-ink-soft">{description}</p>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:mt-6">
            {onRetry && (
              <PrimaryButton icon="refresh" onClick={onRetry} className="h-[52px]">
                다시 불러오기
              </PrimaryButton>
            )}
            <PrimaryLink href={href} tone={onRetry ? "soft" : "navy"} className="h-[52px]">
              {action}
            </PrimaryLink>
          </div>
        </div>
      </main>
    </div>
  );
}
