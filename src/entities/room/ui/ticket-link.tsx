import Link from "next/link";
import type { RoomSummary } from "../api/fetch-rooms";
import { Ticket } from "./ticket";

/** 누르면 그 회의실이 열리는 티켓. */
export function TicketLink({ room }: { room: RoomSummary }) {
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="block h-full rounded-[20px] transition hover:brightness-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
    >
      <Ticket {...room} />
    </Link>
  );
}

/** 회의실을 불러오는 동안 티켓 자리에 보이는 것. */
export function TicketLoading() {
  return (
    <div className="flex h-[146px] overflow-hidden rounded-[20px] bg-white sm:h-[162px]">
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-[15px] pr-4 pl-[22px] motion-safe:animate-pulse sm:pl-10">
        <div className="h-4 w-[130px] rounded-lg bg-line/75" />
        <div className="h-[30px] w-[270px] max-w-full rounded-lg bg-line/75" />
        <div className="h-3.5 w-[170px] rounded-lg bg-line/75" />
      </div>
      <div className="w-[66px] shrink-0 bg-line/50 sm:w-[84px]" />
    </div>
  );
}
