import Image from "next/image";
import { Dialog, DialogHeader, PrimaryButton } from "@/shared/ui";

type Props = { nickname: string; online: boolean; onRemove: () => void; onClose: () => void };

/** 방장이 일행 한 명을 관리하는 창. 한계: 권한 바꾸기는 32번 이슈에서 넣는다. */
export function MemberDialog({ nickname, online, onRemove, onClose }: Props) {
  return (
    <Dialog onClose={onClose} labelledBy="member-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="member-title" title={`${nickname} 님`} sheet onClose={onClose} />
      <div className="flex flex-col gap-4 px-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px]">
        <p className="mt-1 text-label text-ink-soft empty:hidden">{online && "지금 보는 중이에요"}</p>
        <PrimaryButton tone="danger" onClick={onRemove} className={`h-12 w-full ${online ? "" : "mt-4"}`}>
          <Image src="/images/icons/leave-danger.svg" alt="" width={18} height={18} />
          회의실에서 내보내기
        </PrimaryButton>
      </div>
    </Dialog>
  );
}
