import { PrimaryButton } from "@/shared/ui";
import type { useRequestEdit } from "../model/use-request-edit";

type Props = { asking: ReturnType<typeof useRequestEdit>; className: string };

/** 뷰어에게만 보이는 버튼. 기다리는 동안 회색이고, 거절되면 다시 요청할 수 있다. */
export function RequestEditButton({ asking: { waiting, rejected, sending, send }, className }: Props) {
  const look = waiting ? "enabled:bg-line enabled:text-ink-faint enabled:hover:brightness-95" : "";
  return (
    <PrimaryButton disabled={sending} onClick={send} className={`${look} ${className}`}>
      {waiting ? "답을 기다리는 중" : rejected ? "거절됐어요 · 다시 요청" : "편집 권한 요청"}
    </PrimaryButton>
  );
}
