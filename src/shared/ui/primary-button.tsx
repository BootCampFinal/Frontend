import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Shown = { icon?: "plus" | "refresh" | "link"; children: ReactNode };

type LinkProps = Omit<ComponentProps<typeof Link>, "children"> & Shown & { tone?: "navy" | "soft" };

const shape =
  "flex shrink-0 cursor-pointer items-center justify-center gap-[7px] rounded-xl px-[18px] text-body font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";
const navy = `${shape} bg-navy text-white hover:brightness-125`;
const soft = `${shape} bg-navy-soft text-navy hover:brightness-95`;

/** 네이비 버튼. 높이와 너비는 쓰는 곳에서 정한다. */
export function PrimaryButton({ icon, className = "", children, ...button }: Omit<ComponentProps<"button">, "children"> & Shown) {
  return (
    <button
      type="button"
      className={`${navy} disabled:cursor-default disabled:bg-line disabled:text-ink-faint disabled:brightness-100 ${className}`}
      {...button}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}

/** 버튼처럼 생겼지만 다른 주소로 가는 링크. soft는 옆에 더 중요한 버튼이 있을 때 쓰는 연한 색이다. */
export function PrimaryLink({ icon, tone = "navy", className = "", children, ...link }: LinkProps) {
  return (
    <Link className={`${tone === "soft" ? soft : navy} ${className}`} {...link}>
      <Icon name={icon} />
      {children}
    </Link>
  );
}

const Icon = ({ name }: { name: Shown["icon"] }) =>
  name && <Image src={`/images/icons/${name}.svg`} alt="" width={18} height={18} />;
