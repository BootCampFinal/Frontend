"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PrimaryLink } from "@/shared/ui";

/** 화면이 있는 메뉴만 적는다. also는 이 화면 위에 창으로 뜨는 주소다. */
const MENU = [{ name: "내 회의실", href: "/rooms", also: ["/rooms/new"] }];

const focus = "focus-visible:outline-2 focus-visible:outline-navy";

type Props = {
  /** 로그인하지 않아도 열리는 화면에서 끈다. */
  settings?: boolean;
  children?: ReactNode;
};

/** 로그인한 뒤의 화면에 함께 쓰는 위쪽 메뉴. 좁은 화면에서는 로고, children, 설정 버튼만 보인다. */
export function TopMenu({ settings = true, children }: Props) {
  const path = usePathname();
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-line bg-white pr-5 pl-4 sm:h-[77px] sm:pr-[46px] sm:pl-10">
      <div className="flex shrink-0 items-center gap-[38px]">
        <Link href="/rooms" className={`flex h-10 w-[100px] items-center justify-center rounded-lg ${focus}`}>
          <Image src="/images/logo.svg" alt="미정" width={91} height={34} />
        </Link>
        <nav aria-label="위쪽 메뉴" className="flex gap-1 max-md:hidden">
          {MENU.map(({ name, href, also }) => {
            const here = path === href || also.includes(path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={here ? "page" : undefined}
                className={`flex h-[45px] items-center rounded-lg px-4 text-card font-bold transition-colors ${focus} ${here ? "bg-navy-soft text-navy" : "text-ink hover:bg-field"}`}
              >
                {name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="flex min-w-0 items-center gap-[18px]">
        <PrimaryLink icon="plus" href="/rooms/new" scroll={false} className="h-11 max-md:hidden">
          새 회의실
        </PrimaryLink>
        {children}
        {settings && (
          <Link
            href="/me"
            aria-label="내 정보"
            aria-current={path === "/me" ? "page" : undefined}
            className={`flex size-[41px] shrink-0 items-center justify-center rounded-[11px] bg-navy transition hover:brightness-125 focus-visible:outline-offset-2 ${focus}`}
          >
            <Image src="/images/icons/settings-white.svg" alt="" width={20} height={20} />
          </Link>
        )}
      </div>
    </header>
  );
}
