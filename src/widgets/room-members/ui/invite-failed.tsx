import { PrimaryButton, WarningBox } from "@/shared/ui";

export function InviteFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <WarningBox title="초대 링크를 불러오지 못했어요" detail="한 번 더 해 봤는데도 안 됐어요. 잠시 뒤에 다시 눌러 주세요." />
      <PrimaryButton icon="refresh" onClick={onRetry} className="h-[52px] w-full">
        다시 불러오기
      </PrimaryButton>
    </>
  );
}
