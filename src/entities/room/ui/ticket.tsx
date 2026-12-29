import Image from "next/image";
import { periodText, type Period } from "@/shared/lib";
import type { Role } from "../api/fetch-rooms";

const ROLES: Record<Role, string> = { OWNER: "방장", EDITOR: "편집자", VIEWER: "뷰어" };

const TONES = [
  { name: "apricot", style: "bg-apricot text-apricot-ink" },
  { name: "sky", style: "bg-sky text-sky-ink" },
  { name: "green", style: "bg-green text-green-ink" },
  { name: "teal", style: "bg-teal text-teal-ink" },
  { name: "yellow", style: "bg-yellow text-yellow-ink" },
];

type Props = Period & { id?: number; name: string; myRole: Role };

/** 회의실 한 곳을 비행기 표처럼 보여 준다. 아직 만들지 않아 번호가 없으면 「미정」이라고 적는다. */
export function Ticket({ id, name, myRole, startDate, endDate }: Props) {
  // 순서가 바뀌어도 같은 회의실은 늘 같은 색이다
  const tone = TONES[(id ?? 0) % TONES.length];
  const notch = "absolute right-[55.5px] size-[21px] rounded-full bg-page sm:right-[73.5px]";

  return (
    <div className="relative flex h-full min-h-[146px] w-full overflow-hidden rounded-[20px] bg-white sm:min-h-[162px]">
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-[11px] py-5 pr-4 pl-[22px] sm:gap-[15px] sm:pl-10">
        <span className={`flex h-[22px] items-center rounded-md px-1.5 text-tag font-bold ${tone.style}`}>
          {ROLES[myRole]}
        </span>
        <span className="max-w-full text-notice font-bold wrap-anywhere break-keep sm:text-route">{name}</span>
        <span className="flex items-center gap-2 text-label text-ink-soft">
          <Image src="/images/icons/calendar.svg" alt="" width={17} height={17} />
          {periodText({ startDate, endDate })}
        </span>
      </div>
      <div
        aria-hidden="true"
        className={`flex w-[66px] shrink-0 flex-col items-center justify-center gap-2 text-tag font-bold sm:w-[84px] sm:gap-[11px] ${tone.style}`}
      >
        <Image
          src={`/images/tickets/${tone.name}.svg`}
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
