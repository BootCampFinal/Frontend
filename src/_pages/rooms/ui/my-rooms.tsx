"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchRooms, Ticket, type RoomSummary } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { PrimaryButton, PrimaryLink } from "@/shared/ui";
import { EmptyRooms } from "./empty-rooms";

/** 내 회의실 목록(S-02). */
export function MyRooms() {
  const [rooms, setRooms] = useState<RoomSummary[]>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    fetchRooms().then(
      (found) => {
        if (!gone) setRooms(found);
      },
      (error) => {
        // 로그인이 풀렸으면 LoginRedirect가 로그인 화면으로 보낸다
        const loggedOut = error instanceof ApiError && error.code === "AUTH_REQUIRED";
        if (!gone && !loggedOut) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [tries]);

  function retry() {
    setFailed(false);
    setTries(tries + 1);
  }

  let content = <Loading />;
  if (failed) content = <LoadFailed onRetry={retry} />;
  else if (rooms) content = <RoomList rooms={rooms} />;

  if (rooms?.length === 0)
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16">
        <EmptyRooms />
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-[1252px] px-5 pt-5 pb-16 sm:pt-[39px] lg:px-10">
      <div className="mb-4 flex min-h-11 items-center justify-between gap-4 sm:mb-8 sm:min-h-[68px] sm:items-end">
        <div className="flex flex-col gap-1 self-center sm:self-start">
          <h1 className="text-notice font-bold text-ink-strong sm:text-screen">내 회의실</h1>
          {rooms && (
            <p className="text-body break-keep text-ink-soft max-sm:hidden">만들었거나 초대받은 회의실만 보여요.</p>
          )}
        </div>
        {rooms && (
          <PrimaryLink icon="plus" href="/rooms/new" scroll={false} className="h-11 max-sm:w-11 max-sm:gap-0 max-sm:px-0">
            <span className="max-sm:sr-only">새 회의실</span>
          </PrimaryLink>
        )}
      </div>
      {content}
    </div>
  );
}

const grid = "grid grid-cols-1 gap-3.5 sm:gap-[22px] lg:grid-cols-2";
const focusRing =
  "rounded-[20px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

function RoomList({ rooms }: { rooms: RoomSummary[] }) {
  return (
    <ul className={grid}>
      {rooms.map((room) => (
        <li key={room.id}>
          <Link href={`/rooms/${room.id}`} className={`block h-full hover:brightness-[.98] ${focusRing}`}>
            <Ticket {...room} />
          </Link>
        </li>
      ))}
      <li className="max-sm:hidden">
        <Link
          href="/rooms/new"
          scroll={false}
          className={`flex h-full min-h-[162px] items-center justify-center gap-3.5 border border-dashed border-ink-faint/50 text-left font-bold hover:bg-white ${focusRing}`}
        >
          <Image src="/images/coral-map.svg" alt="" width={127} height={164} className="h-[114.8px] w-[88.9px]" />
          <span className="flex flex-col gap-[3px]">
            <span className="text-body">다음 여행은 어디로 갈까요?</span>
            <span className="text-label text-navy">새 회의실 만들기</span>
          </span>
        </Link>
      </li>
    </ul>
  );
}

function Loading() {
  return (
    <div role="status" className={grid}>
      <span className="sr-only">회의실을 불러오는 중이에요.</span>
      {[1, 2, 3, 4].map((key) => (
        <div key={key} className="flex h-[146px] overflow-hidden rounded-[20px] bg-white sm:h-[162px]">
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-[15px] pr-4 pl-[22px] motion-safe:animate-pulse sm:pl-10">
            <div className="h-4 w-[130px] rounded-lg bg-line/75" />
            <div className="h-[30px] w-[270px] max-w-full rounded-lg bg-line/75" />
            <div className="h-3.5 w-[170px] rounded-lg bg-line/75" />
          </div>
          <div className="w-[66px] shrink-0 bg-line/50 sm:w-[84px]" />
        </div>
      ))}
    </div>
  );
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center pt-[34px] text-center">
      <Image src="/images/coral-map.svg" alt="" width={127} height={164} />
      <div role="alert" className="mt-5 flex flex-col gap-1.5 break-keep">
        <p className="text-panel font-bold text-ink-strong">회의실을 불러오지 못했어요</p>
        <p className="text-body text-ink-soft">인터넷 연결을 확인하고 다시 눌러 주세요.</p>
      </div>
      <PrimaryButton icon="refresh" onClick={onRetry} className="mt-[22px] h-[50px]">
        다시 불러오기
      </PrimaryButton>
    </div>
  );
}
