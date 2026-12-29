import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Shown = { icon?: "plus" | "refresh"; children: ReactNode };

const shape =
  "flex shrink-0 cursor-pointer items-center justify-center gap-[7px] rounded-xl bg-navy px-[18px] text-body font-bold whitespace-nowrap text-white transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

/** 네이비 버튼. 높이와 너비는 쓰는 곳에서 정한다. */
export function PrimaryButton({ icon, className = "", children, ...button }: Omit<ComponentProps<"button">, "children"> & Shown) {
  return (
    <button
      type="button"
      className={`${shape} disabled:cursor-default disabled:bg-line disabled:text-ink-faint disabled:brightness-100 ${className}`}
      {...button}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}

/** 네이비 버튼과 똑같이 생겼지만 다른 주소로 가는 링크. */
export function PrimaryLink({ icon, className = "", children, ...link }: Omit<ComponentProps<typeof Link>, "children"> & Shown) {
  return (
    <Link className={`${shape} ${className}`} {...link}>
      <Icon name={icon} />
      {children}
    </Link>
  );
}

const Icon = ({ name }: { name: Shown["icon"] }) =>
  name && <Image src={`/images/icons/${name}.svg`} alt="" width={18} height={18} />;
