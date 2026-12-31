import Image from "next/image";
import Link from "next/link";
import { TicketLink, TicketLoading, type RoomSummary } from "@/entities/room";
import { PrimaryButton } from "@/shared/ui";

const SHOWN = 2;
const grid = "grid grid-cols-1 gap-3 sm:gap-[22px] lg:grid-cols-2";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

type Props = { rooms?: RoomSummary[]; failed: boolean; onRetry: () => void };

/** 최근에 바뀐 회의실 두 개. */
export function RecentRooms({ rooms, failed, onRetry }: Props) {
  let content = <Loading />;
  if (failed) content = <LoadFailed onRetry={onRetry} />;
  else if (rooms?.length === 0) content = <NoRooms />;
  else if (rooms)
    content = (
      <ul className={grid}>
        {rooms.slice(0, SHOWN).map((room) => (
          <li key={room.id}>
            <TicketLink room={room} />
          </li>
        ))}
      </ul>
    );

  return (
    <section className="mx-auto w-full max-w-[1252px] px-5 pt-5 lg:px-10 lg:pt-[46px]">
      <div className="mb-3 flex items-center justify-between gap-4 sm:mb-6">
        <h2 className="text-panel font-bold text-ink-strong sm:text-title">내 회의실</h2>
        {!failed && !!rooms?.length && (
          <Link
            href="/rooms"
            className={`-my-3 -mr-2 flex min-h-11 items-center rounded-lg px-2 text-label font-bold text-navy hover:underline ${focus}`}
          >
            모두 보기
          </Link>
        )}
      </div>
      {content}
    </section>
  );
}

function Loading() {
  return (
    <div role="status" className={grid}>
      <span className="sr-only">회의실을 불러오는 중이에요.</span>
      <TicketLoading />
      <TicketLoading />
    </div>
  );
}

function NoRooms() {
  return (
    <Link
      href="/rooms/new"
      className={`flex min-h-[162px] items-center justify-center gap-3.5 rounded-[20px] border border-dashed border-ink-faint/50 font-bold transition hover:bg-white ${focus}`}
    >
      <Coral />
      <span className="flex flex-col gap-[3px]">
        <span className="text-body">아직 회의실이 없어요</span>
        <span className="text-label text-navy">첫 회의실 만들기</span>
      </span>
    </Link>
  );
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[162px] items-center justify-center gap-6 rounded-[20px] bg-white px-5 py-[22px] max-sm:flex-col max-sm:gap-3.5 max-sm:text-center">
      <Coral />
      <div role="alert" className="flex flex-col gap-[3px] text-body break-keep">
        <p className="font-bold">회의실을 불러오지 못했어요</p>
        <p className="text-ink-soft">인터넷 연결을 확인하고 다시 눌러 주세요.</p>
      </div>
      <PrimaryButton icon="refresh" onClick={onRetry} className="h-[50px]">
        다시 불러오기
      </PrimaryButton>
    </div>
  );
}

/** 인터넷이 끊긴 뒤에도 보이게 미리 받아 둔다. */
const Coral = () => (
  <Image src="/images/coral-map.svg" alt="" width={127} height={164} loading="eager" className="h-[114.8px] w-[88.9px] shrink-0" />
);
