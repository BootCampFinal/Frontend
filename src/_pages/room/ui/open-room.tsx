import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { canEdit, type RoomState } from "@/entities/room";
import { firstDay, tripDates, tripText } from "@/shared/lib";
import { OnlineMembers } from "@/widgets/room-members";
import { DayList } from "./day-list";

type View = "map" | "plan" | "places";

/** 불러온 회의실. 넓은 화면은 세 칸을 나란히, 좁은 화면은 하나씩 보여 준다. */
export function OpenRoom({ state }: { state: RoomState }) {
  const { room, places, planItems } = state;
  const [view, setView] = useState<View>("plan");
  const [picked, setPicked] = useState<number>();
  const dates = tripDates(room);
  // 다른 사람이 기간을 줄여 고른 날이 없어지면 마지막 날을 고른다
  const day = Math.min(picked ?? firstDay(dates), dates.length);

  const panel = (name: View) => (view === name ? "" : "max-lg:hidden");

  return (
    <div className="flex h-dvh flex-col bg-white">
      <header className="flex h-[60px] shrink-0 items-center pr-4 pl-1.5 lg:h-[77px] lg:gap-[18px] lg:border-b lg:border-line lg:pr-6 lg:pl-8">
        <Link
          href="/rooms"
          aria-label="내 회의실로 가기"
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[11px] focus-visible:outline-2 focus-visible:outline-navy"
        >
          <Image src="/images/icons/back.svg" alt="" width={24} height={24} className="lg:hidden" />
          <Image src="/images/logo.svg" alt="" width={91} height={34} className="mr-[5px] max-lg:hidden" />
        </Link>
        <div className="h-8 w-px shrink-0 bg-line max-lg:hidden" />
        <div className="min-w-0 max-lg:flex-1">
          <h1 className="truncate text-card font-bold lg:text-panel">{room.name}</h1>
          <p className="truncate text-tag text-ink-soft lg:text-caption">{tripText(room)}</p>
        </div>
        {!canEdit(state) && (
          <p className="ml-2 flex h-[30px] shrink-0 items-center gap-1.5 rounded-lg bg-tile px-2.5 text-caption font-bold text-ink-soft lg:ml-0">
            <Image src="/images/icons/eye.svg" alt="" width={15} height={15} />
            보기만 할 수 있어요
          </p>
        )}
        <div className="ml-auto pl-2">
          <OnlineMembers {...state} />
        </div>
      </header>

      <div className="border-b border-line px-4 pt-1 pb-2 lg:hidden">
        <div role="group" aria-label="보기 고르기" className="flex h-11 rounded-xl bg-tile p-1">
          <ViewButton name="map" view={view} onPick={setView}>
            지도
          </ViewButton>
          <ViewButton name="plan" view={view} onPick={setView}>
            일정
          </ViewButton>
          <ViewButton name="places" view={view} onPick={setView}>
            후보지 <span className="text-caption font-normal text-ink-faint">{places.length}</span>
          </ViewButton>
        </div>
      </div>

      <main className="flex min-h-0 flex-1">
        <section
          aria-labelledby="places-title"
          className={`w-full shrink-0 overflow-y-auto border-line px-4 pt-[18px] pb-6 lg:w-[300px] lg:border-r lg:px-3 ${panel("places")}`}
        >
          <div className="mb-3 flex min-h-[34px] items-center gap-[7px] max-lg:sr-only">
            <h2 id="places-title" className="text-panel font-bold">
              후보지
            </h2>
            <span className="rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">{places.length}</span>
          </div>
          {/* 한계: 검색, 폴더, 후보지 카드는 8번 이슈에서 여기에 넣는다. */}
          {places.length === 0 && (
            <div className="flex flex-col items-center gap-2.5 rounded-[14px] border border-dashed border-ink-faint/50 px-3.5 py-[26px] text-center">
              <Image src="/images/yellow-ticket.svg" alt="" width={92} height={98} />
              <p className="text-body font-bold">가고 싶은 곳을 모아 보세요</p>
            </div>
          )}
        </section>

        <section
          aria-labelledby="plan-title"
          className={`w-full shrink-0 overflow-y-auto px-4 pt-[18px] pb-10 lg:w-[372px] ${panel("plan")}`}
        >
          <h2 id="plan-title" className="mb-3.5 flex min-h-[34px] items-center text-panel font-bold max-lg:sr-only">
            일정
          </h2>
          <DayList dates={dates} items={planItems} day={day} onPickDay={setPicked} />
        </section>

        {/* 한계: 카카오맵은 11번 이슈에서 여기에 넣는다. */}
        <section
          aria-label="지도"
          className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-3 bg-map ${panel("map")}`}
        >
          <Image src="/images/coral-map.svg" alt="" width={106} height={137} />
          <p className="text-body font-bold">지도는 아직 준비 중이에요</p>
        </section>
      </main>
    </div>
  );
}

type ViewButtonProps = { name: View; view: View; onPick: (view: View) => void; children: ReactNode };

function ViewButton({ name, view, onPick, children }: ViewButtonProps) {
  const chosen = name === view;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={() => onPick(name)}
      className={`flex flex-1 cursor-pointer items-center justify-center gap-[5px] rounded-[9px] text-label font-bold focus-visible:outline-2 focus-visible:outline-navy ${chosen ? "bg-white text-navy shadow-card" : "text-ink-soft"}`}
    >
      {children}
    </button>
  );
}
