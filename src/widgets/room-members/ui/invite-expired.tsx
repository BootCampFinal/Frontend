import { PrimaryButton, WarningBox } from "@/shared/ui";

type OwnerProps = { renewing: boolean; onRenew: () => void };

/** 방장에게 만료를 알리고 새 링크를 만들게 한다. */
export function InviteExpired({ renewing, onRenew }: OwnerProps) {
  return (
    <>
      <WarningBox tone="apricot" title="초대 링크가 만료됐어요" detail="링크는 7일 동안 쓸 수 있어요. 새로 만들어서 보내 주세요." />
      <PrimaryButton icon="link" disabled={renewing} onClick={onRenew} className="h-[52px] w-full">
        {renewing ? "만드는 중…" : "새 링크 만들기"}
      </PrimaryButton>
      <p className="text-label break-keep text-ink-soft">전 링크로 이미 들어온 일행은 그대로 있어요.</p>
    </>
  );
}

/** 방장이 아닌 일행에게 만료를 알린다. 새 링크는 방장만 만들 수 있다. */
export function AskOwner({ owner, onClose }: { owner?: string; onClose: () => void }) {
  return (
    <>
      <WarningBox
        tone="apricot"
        title="초대 링크가 만료됐어요"
        detail={`새 링크는 방장만 만들 수 있어요. ${owner} 님에게 부탁해 주세요.`}
      />
      <PrimaryButton onClick={onClose} className="h-[52px] w-full">
        알겠어요
      </PrimaryButton>
    </>
  );
}

export function RenewFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <WarningBox title="초대 링크를 만들지 못했어요" detail="한 번 더 해 봤는데도 안 됐어요. 잠시 뒤에 다시 눌러 주세요." />
      <PrimaryButton icon="refresh" onClick={onRetry} className="h-[52px] w-full">
        다시 만들기
      </PrimaryButton>
    </>
  );
}
