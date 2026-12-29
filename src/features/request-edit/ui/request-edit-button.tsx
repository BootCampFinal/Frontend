import { PrimaryButton } from "@/shared/ui";
import type { useRequestEdit } from "../model/use-request-edit";

type Props = { asking: ReturnType<typeof useRequestEdit>; className: string };

/** 뷰어에게만 보이는 버튼. 기다리는 동안 회색이지만, 거절됐을 수 있어 다시 누를 수 있다. */
export function RequestEditButton({ asking: { waiting, sending, send }, className }: Props) {
  const look = waiting ? "enabled:bg-line enabled:text-ink-faint enabled:hover:brightness-95" : "";
  return (
    <PrimaryButton disabled={sending} onClick={send} className={`${look} ${className}`}>
      {waiting ? "답을 기다리는 중" : "편집 권한 요청"}
    </PrimaryButton>
  );
}
