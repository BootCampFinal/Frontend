import Image from "next/image";
import { periodText, type Period } from "@/shared/lib";
import { findTransport, type Journey } from "../model/journey";
import { ROLE_NAMES, type Role } from "../model/roles";
import { TONES, type Tone } from "./tones";
import { TransportIcon } from "./transport-icon";

type Props = Period & Partial<Journey> & { id?: number; name: string; myRole: Role; memberCount?: number };

/** 회의실 한 곳을 비행기 표처럼 보여 준다. 아직 정하지 않은 곳과, 만들지 않아 없는 번호는 「미정」이라고 적는다. */
export function Ticket({ id, name, myRole, startDate, endDate, departure, destination, transport, memberCount }: Props) {
  const ride = findTransport(transport);
  // 타고 갈 것을 정하지 않았으면 회의실마다 색을 다르게 준다. 순서가 바뀌어도 같은 회의실은 늘 같은 색이다
  const names = Object.keys(TONES) as Tone[];
  const tone = ride?.tone ?? names[(id ?? 0) % names.length];
  const style = TONES[tone];
  const notch = "absolute right-[55.5px] size-[21px] rounded-full bg-page sm:right-[73.5px]";
  const dots = "h-0.5 w-6 min-w-0 bg-[repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_4px)] opacity-50 sm:w-[43px]";

  return (
    <div className="relative flex h-full min-h-[146px] w-full overflow-hidden rounded-[20px] bg-white sm:min-h-[162px]">
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-[11px] py-5 pr-4 pl-[22px] sm:gap-[15px] sm:pl-10">
        <span className="flex max-w-full items-center gap-[9px]">
          <span className="min-w-0 text-body font-bold wrap-anywhere break-keep text-ink-soft">{name}</span>
          <span className={`flex h-[22px] shrink-0 items-center rounded-md px-1.5 text-tag font-bold ${style}`}>
            {ROLE_NAMES[myRole]}
          </span>
        </span>
        <span className="flex max-w-full items-center gap-[11px] text-notice font-bold max-[359px]:text-panel sm:gap-[17px] sm:text-route">
          <Place name={departure} label="출발지" />
          {/* 좁으면 지역 이름보다 점선이 먼저 줄어든다 */}
          <span className={`flex min-w-7 shrink-[9999] items-center gap-[5px] bg-transparent! ${style}`}>
            <span className={dots} />
            <TransportIcon transport={ride?.code} />
            {ride && <span className="sr-only">{ride.name}</span>}
            <span className={dots} />
          </span>
          <Place name={destination} label="도착지" />
        </span>
        <span className="flex flex-wrap items-center gap-2 text-label text-ink-soft">
          <span className="flex items-center gap-2">
            <Image src="/images/icons/calendar.svg" alt="" width={17} height={17} />
            {periodText({ startDate, endDate })}
          </span>
          {memberCount !== undefined && (
            <span className="flex items-center gap-2">
              <Image src="/images/icons/people.svg" alt="" width={17} height={17} />
              {memberCount}명
            </span>
          )}
        </span>
      </div>
      <div
        aria-hidden="true"
        className={`flex w-[66px] shrink-0 flex-col items-center justify-center gap-2 text-tag font-bold sm:w-[84px] sm:gap-[11px] ${style}`}
      >
        <Image
          src={`/images/tickets/${tone}.svg`}
          alt=""
          width={37}
          height={81}
          className="h-[68.04px] w-[31.08px] sm:h-[81px] sm:w-[37px]"
        />
        {id === undefined ? "미정" : `MJ${String(id).padStart(3, "0")}`}
      </div>
      <span className={`-top-[10.5px] ${notch}`} />
      <span className={`-bottom-[10.5px] ${notch}`} />
    </div>
  );
}

function Place({ name, label }: { name?: string | null; label: string }) {
  return (
    <span className={`min-w-0 truncate ${name ? "" : "text-ink-faint"}`}>
      <span className="sr-only">{label} </span>
      {name ?? "미정"}
    </span>
  );
}
