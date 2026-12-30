import { PrimaryButton } from "@/shared/ui";
import type { useRequestEdit } from "../model/use-request-edit";

type Props = {
  asking: ReturnType<typeof useRequestEdit>;
  /** 거절된 뒤의 글자. 없으면 처음 글자로 돌아온다. */
  again?: string;
  className: string;
};

/** 뷰어에게만 보이는 버튼. 기다리는 동안 회색이다. */
export function RequestEditButton({ asking: { waiting, rejected, sending, send }, again, className }: Props) {
  const label = (rejected && again) || "편집 권한 요청";
  const look = waiting ? "enabled:bg-line enabled:text-ink-faint enabled:hover:brightness-95" : "";
  return (
    <PrimaryButton disabled={sending} onClick={send} className={`${look} ${className}`}>
      {waiting ? "답을 기다리는 중" : label}
    </PrimaryButton>
  );
}
