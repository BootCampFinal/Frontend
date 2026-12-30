import { useMemberColor } from "@/entities/room";

/** 일행의 얼굴 자리. `index`는 일행 목록에서의 차례다. `ringed`는 색이 있는 바탕 위에 놓을 때 쓴다. */
export function MemberFace({ nickname, index, ringed }: { nickname: string; index: number; ringed?: boolean }) {
  const colorOf = useMemberColor();
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full text-body font-bold text-navy ${ringed ? "size-[38px] border-[2.4px] border-white" : "mx-[2.4px] size-[33.2px]"}`}
      style={colorOf(index)}
    >
      {Array.from(nickname)[0]}
    </span>
  );
}

export const OnlineMark = ({ className = "" }: { className?: string }) => (
  <span className={`flex shrink-0 items-center gap-1 text-caption text-[#1f7a5c] ${className}`}>
    <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
    지금 보는 중
  </span>
);
