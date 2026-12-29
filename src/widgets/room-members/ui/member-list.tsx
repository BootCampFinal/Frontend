import Image from "next/image";
import { ROLE_NAMES, type Role, type RoomState } from "@/entities/room";

const COLORS = ["#ffd9d3", "#cdebdd", "#ffe7b3", "#cfe4f8"];

/** 회의실 일행. 한계: 「지금 보는 중」은 13번, 권한 바꾸기는 32번 이슈에서 넣는다. */
export function MemberList({ members, myMemberId }: { members: RoomState["members"]; myMemberId: number }) {
  return (
    <section aria-labelledby="members-title" className="flex shrink-0 flex-col gap-1">
      <h3 id="members-title" className="text-label font-bold text-ink-soft">
        일행 {members.length}명
      </h3>
      <ul className="flex flex-col gap-1">
        {members.map(({ id, nickname, role }, index) => (
          <li key={id} className="flex h-14 items-center gap-[11px]">
            <span
              aria-hidden="true"
              className="mx-[2.4px] flex size-[33.2px] shrink-0 items-center justify-center rounded-full text-body font-bold text-navy"
              style={{ background: COLORS[index % COLORS.length] }}
            >
              {Array.from(nickname)[0]}
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-[7px]">
              <span className="truncate text-body font-bold">{nickname}</span>
              {id === myMemberId && <span className="shrink-0 text-caption text-ink-faint">나</span>}
            </span>
            <span className="flex shrink-0 items-center gap-[5px] px-3 text-label font-bold text-ink-soft">
              {role === "OWNER" && <Image src="/images/icons/crown.svg" alt="" width={15} height={15} />}
              {ROLE_NAMES[role as Role]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
