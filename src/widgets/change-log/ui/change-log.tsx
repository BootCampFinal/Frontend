"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { memberColor, type RoomState } from "@/entities/room";
import { PrimaryButton, WarningBox } from "@/shared/ui";
import type { Change } from "../api/fetch-changes";
import { changedWhen } from "../model/changed-when";
import { describeChange } from "../model/describe-change";
import { useChanges } from "../model/use-changes";

type Props = {
  roomId: number;
  /** 바뀔 때마다 기록을 다시 받는다. */
  version: number;
  members: RoomState["members"];
  onClose: () => void;
};

/** 누가 언제 무엇을 바꿨는지 보는 칸 (F-SYNC-05). 넓은 화면은 지도 위에, 좁은 화면은 한 화면에 가득 보인다. */
export function ChangeLog({ roomId, version, members, onClose }: Props) {
  const { page, failed, retry, more, loadMore } = useChanges(roomId, version);
  const now = useNow();
  const close = useRef<HTMLButtonElement>(null);

  // 칸이 열리면 안으로, 닫히면 열었던 버튼으로 초점을 옮긴다
  useEffect(() => {
    const opener = document.activeElement;
    close.current?.focus();
    return () => {
      const lost = !document.activeElement || document.activeElement === document.body;
      if (lost && opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  let content = <Loading />;
  if (failed) {
    content = (
      <Nothing image="coral-map" title="변경 기록을 불러오지 못했어요" detail="잠시 뒤에 다시 눌러 주세요.">
        <PrimaryButton icon="refresh" onClick={retry} className="mt-4 h-12">
          다시 불러오기
        </PrimaryButton>
      </Nothing>
    );
  } else if (page?.items.length === 0) {
    content = <Nothing image="yellow-ticket" title="아직 바뀐 것이 없어요" detail="누가 무엇을 바꿨는지 여기에 모여요." />;
  } else if (page) {
    content = (
      <>
        {groupByDay(page.items, now).map(({ day, rows }) => (
          <section key={rows[0].id} aria-label={day} className="flex flex-col gap-1.5 not-first:mt-1.5">
            <h3 className="text-caption font-bold text-ink-soft">{day}</h3>
            <ul className="flex flex-col gap-1.5">
              {rows.map(({ when, ...change }) => (
                <Row
                  key={change.id}
                  change={change}
                  when={when}
                  // 한계: 서버가 일행 번호를 주지 않아 닉네임으로 찾는다. 닉네임이 같은 일행은 색도 같다
                  index={members.findIndex(({ nickname }) => nickname === change.nickname)}
                />
              ))}
            </ul>
          </section>
        ))}
        {more === "failed" && <WarningBox title="더 불러오지 못했어요" detail="잠시 뒤에 다시 눌러 주세요." />}
        {page.hasNext && (
          <button
            type="button"
            aria-disabled={more === "loading"}
            onClick={loadMore}
            className="h-11 shrink-0 cursor-pointer rounded-[10px] bg-tile text-label font-bold text-ink-soft hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy aria-disabled:cursor-default"
          >
            {{ idle: "더 보기", loading: "불러오는 중…", failed: "다시 시도" }[more]}
          </button>
        )}
      </>
    );
  }

  return (
    <section
      aria-labelledby="change-log-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className="absolute inset-0 z-10 flex flex-col bg-white lg:left-auto lg:w-[392px] lg:shadow-dialog"
    >
      <div className="flex h-14 shrink-0 items-center gap-1 pl-1.5 lg:h-auto lg:justify-between lg:px-5 lg:pt-5">
        <button
          ref={close}
          type="button"
          aria-label="변경 기록 닫기"
          onClick={onClose}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] hover:bg-line focus-visible:outline-2 focus-visible:outline-navy lg:order-last lg:size-[35px] lg:bg-tile"
        >
          <Image src="/images/icons/back.svg" alt="" width={24} height={24} className="lg:hidden" />
          <Image src="/images/icons/close.svg" alt="" width={18} height={18} className="max-lg:hidden" />
        </button>
        <h2 id="change-log-title" className="text-panel font-bold">
          변경 기록
        </h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-4 pt-2 pb-4 lg:px-5 lg:pt-3.5 lg:pb-5">
        {content}
      </div>
    </section>
  );
}

/** 「12분 전」이 멈춰 있지 않게 1분마다 새로 센다. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function groupByDay(changes: Change[], now: Date) {
  const groups: { day: string; rows: (Change & { when: string })[] }[] = [];
  for (const change of changes) {
    const { group, text } = changedWhen(change.changedAt, now);
    if (groups.at(-1)?.day !== group) groups.push({ day: group, rows: [] });
    groups.at(-1)!.rows.push({ ...change, when: text });
  }
  return groups;
}

/** `index`는 일행 목록에서의 차례다. 나간 사람은 -1이고 회색이다. */
function Row({ change, when, index }: { change: Change; when: string; index: number }) {
  const { did, detail } = describeChange(change);
  return (
    <li className="flex gap-[11px] border-b border-line py-[13px]">
      <span
        aria-hidden="true"
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-white text-caption font-bold text-navy ${index < 0 ? "bg-line" : ""}`}
        style={index < 0 ? undefined : { backgroundColor: memberColor(index) }}
      >
        {[...change.nickname][0]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px] break-words">
        <p className="text-label font-bold">
          {change.nickname} 님이 {did}
        </p>
        {/* 덮인 메모를 다시 옮겨 적을 수 있게 줄이지 않고 다 보여 준다 */}
        <p className="text-caption whitespace-pre-line text-ink-soft">{detail}</p>
        <time dateTime={change.changedAt} className="text-tag text-ink-faint">
          {when}
        </time>
      </div>
    </li>
  );
}

const block = "bg-line/75 motion-safe:animate-pulse";

function Loading() {
  return (
    <div role="status" className="flex flex-col gap-1.5">
      <span className="sr-only">변경 기록을 불러오는 중이에요.</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex gap-[11px] border-b border-line py-[13px]">
          <div className={`${block} size-8 shrink-0 rounded-full`} />
          <div className="flex flex-col gap-[9px]">
            <div className={`${block} h-4 w-[180px] rounded-md`} />
            <div className={`${block} h-3.5 w-[240px] rounded-md`} />
            <div className={`${block} h-3 w-[50px] rounded-md`} />
          </div>
        </div>
      ))}
    </div>
  );
}

type NothingProps = { image: string; title: string; detail: string; children?: ReactNode };

function Nothing({ image, title, detail, children }: NothingProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 pt-[150px] text-center">
      <Image src={`/images/${image}.svg`} alt="" width={110} height={118} className="mb-3.5 h-[118px] w-auto" />
      <p className="text-panel font-bold break-keep text-ink-strong">{title}</p>
      <p className="text-body break-keep text-ink-soft">{detail}</p>
      {children}
    </div>
  );
}
