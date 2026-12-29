import { PrimaryButton } from "@/shared/ui";
import { MemberFace, OnlineMark } from "./member-face";

type Props = {
  nickname: string;
  /** 일행 목록에서의 차례 */
  index: number;
  online: boolean;
  saving: boolean;
  onDecide: (approve: boolean) => void;
};

/** 편집 권한을 요청한 일행. 방장에게만 보인다. */
export function RequestBox({ nickname, index, online, saving, onDecide }: Props) {
  return (
    <div className="rounded-xl bg-navy-soft px-2.5 pt-0.5 pb-2.5">
      <div className="flex h-14 items-center gap-[11px]">
        <MemberFace nickname={nickname} index={index} ringed />
        <span className="flex min-w-0 flex-1 items-center gap-[7px]">
          <span className="truncate text-body font-bold">{nickname}</span>
          {online && <OnlineMark className="max-sm:sr-only" />}
        </span>
        <span className="flex shrink-0 gap-1.5">
          <PrimaryButton disabled={saving} onClick={() => onDecide(true)} className="h-9">
            <span>
              <span className="sr-only">{nickname} 님의 요청</span> 허용
            </span>
          </PrimaryButton>
          <PrimaryButton tone="outline" disabled={saving} onClick={() => onDecide(false)} className="h-9">
            <span>
              <span className="sr-only">{nickname} 님의 요청</span> 거절
            </span>
          </PrimaryButton>
        </span>
      </div>
      <p className="pl-[49px] text-caption text-ink-soft">함께 고치고 싶다고 했어요</p>
    </div>
  );
}
