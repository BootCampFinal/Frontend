import Image from "next/image";
import type { SaveStatus } from "@/shared/lib";

const SIGNS = {
  saving: { icon: "saving", text: "저장하는 중" },
  saved: { icon: "cloud", text: "저장됨" },
  failed: { icon: "unsaved", text: "저장하지 못했어요" },
};

/** 자동으로 저장하는 것이 어떻게 됐는지. `textClass`로 좁은 화면에서 글을 숨길 수 있다. */
export function SaveSign({ status, textClass }: { status: Exclude<SaveStatus, "idle">; textClass?: string }) {
  const { icon, text } = SIGNS[status];
  return (
    <span className={`flex items-center gap-1.5 text-caption leading-[20.1px] font-bold ${status === "failed" ? "text-danger" : "text-ink-soft"}`}>
      <Image src={`/images/icons/${icon}.svg`} alt="" width={15} height={15} />
      <span className={textClass}>{text}</span>
    </span>
  );
}
