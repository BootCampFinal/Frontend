import { Dialog, DialogHeader } from "./dialog";
import { PrimaryButton } from "./primary-button";

/** 저장하지 못한 것을 버리고 닫을지 묻는 창. 「닫기」를 눌러야만 버린다. */
export function LeaveDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <Dialog onClose={onStay} labelledBy="leave-title" sheet className="bg-white sm:w-[480px]">
      <DialogHeader id="leave-title" title="아직 저장하지 못한 것이 있어요" sheet onClose={onStay} />
      <div className="flex flex-col gap-[18px] px-4 pt-[18px] pb-[38px] sm:px-[31px] sm:pb-[31px]">
        <p className="text-body text-ink-soft">지금 닫으면 방금 적은 내용이 사라져요.</p>
        <div className="flex gap-[9px]">
          <PrimaryButton tone="outline" onClick={onLeave} className="h-[52px] flex-1">
            닫기
          </PrimaryButton>
          <PrimaryButton onClick={onStay} className="h-[52px] flex-1">
            계속 적기
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
