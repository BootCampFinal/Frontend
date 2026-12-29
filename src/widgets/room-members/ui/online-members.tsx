import { roleName, type RoomState } from "@/entities/room";

/** 피그마의 「참석자」 색. 일행 순서대로 쓴다. */
const COLORS = ["#ffd9d3", "#cdebdd", "#ffe7b3", "#cfe4f8", "#e2dbf6"];
// 한계: 피그마에 네 명까지만 있다. 더 많으면 얼굴은 앞의 몇 명만 보이고 수만 는다
const MOST_WIDE = 4;
const MOST_NARROW = 3;

type Props = Pick<RoomState, "members" | "myMemberId" | "onlineMemberIds">;

/** 지금 회의실을 보고 있는 일행 (F-MEMBER-01). 좁은 화면에서는 얼굴만 보인다. */
export function OnlineMembers({ members, myMemberId, onlineMemberIds }: Props) {
  const online = members
    .map((member, index) => ({ ...member, color: COLORS[index % COLORS.length] }))
    .filter(({ id }) => id === myMemberId || onlineMemberIds.includes(id)); // 연결이 끊겨도 나는 보고 있다

  return (
    <section aria-label="지금 보는 사람" className="flex shrink-0 items-center gap-[9px] lg:px-2">
      <ul className="flex">
        {online.map(({ id, nickname, role, color }, index) => (
          <li
            key={id}
            title={`${nickname} · ${roleName(role)}`}
            className={`flex size-7 items-center justify-center rounded-full border-[1.75px] border-white text-[11.375px] font-bold text-navy not-first:-ml-2 lg:size-[34px] lg:border-[2.125px] lg:text-[13.813px] ${hidden(index)}`}
            style={{ backgroundColor: color }}
          >
            <span aria-hidden="true">{[...nickname][0]}</span>
            <span className="sr-only">
              {nickname}, {roleName(role)}
            </span>
          </li>
        ))}
      </ul>
      <p className={`text-caption text-ink-soft ${online.length > MOST_NARROW ? "" : "max-lg:hidden"}`}>
        {online.length}명<span className="max-lg:hidden"> 보는 중</span>
      </p>
    </section>
  );
}

/** 자리가 없어 얼굴을 빼도 화면 읽기 프로그램은 모두 읽는다. */
function hidden(index: number) {
  if (index >= MOST_WIDE) return "sr-only";
  return index >= MOST_NARROW ? "max-lg:sr-only" : "";
}
