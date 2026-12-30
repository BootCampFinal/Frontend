"use client";

import Image from "next/image";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import type { Folder, Place } from "@/entities/place";
import { usePlaceSearch, type Area, type FoundPlace } from "@/features/search-place";
import { PrimaryButton, WarningBox } from "@/shared/ui";
import { ResultCard } from "./result-card";

/** 지도에 보일 결과. followsMap이면 지도를 옮겨 다시 찾을 수 있다. */
export type SearchResult = { places: FoundPlace[]; followsMap: boolean };
export type PlaceSearchHandle = { searchHere: (area: Area) => void };

type Props = {
  ref?: Ref<PlaceSearchHandle>;
  roomId: number;
  folders: Folder[];
  places: Place[];
  onBack: () => void;
  /** 찾는 대신 지도에 직접 핀을 찍으러 간다. */
  onPin: () => void;
  /** 보고 있는 지도의 범위. 지도를 못 폈으면 없다. */
  look: () => Area | undefined;
  /** 보이는 결과가 바뀌었다. 화면이 닫히면 빈 목록을 넘긴다. */
  onFound: (result: SearchResult) => void;
  /** 후보지를 담았다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 장소를 찾아 폴더에 담는 화면. 넓은 화면은 후보지 칸에, 좁은 화면은 한 화면에 가득 보인다. */
export function PlaceSearch({ ref, roomId, folders, places, onBack, onPin, look, onFound, onChanged }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const { text, type, searchHere, more, retry, found, followsMap, onlyNear, loading, failed } = usePlaceSearch(roomId, look);
  useImperativeHandle(ref, () => ({ searchHere }));
  const memory = `mijeong.folder.${roomId}`; // 마지막에 고른 폴더를 회의실마다 기억한다
  const [folderId, setFolderId] = useState(() => Number(localStorage.getItem(memory)));
  // 기억한 폴더가 지워졌으면 기본 폴더에 담는다
  const folder = folders.find(({ id }) => id === folderId) ?? folders.find(({ isDefault }) => isDefault) ?? folders[0];
  const added = new Set(places.map(({ publicPlaceId }) => publicPlaceId));

  const shown = failed === "first" ? undefined : found?.items;
  useEffect(() => {
    if (!shown?.length) return; // 결과가 없을 때 빈 목록을 새로 넘기면 보던 지도가 움직인다
    onFound({ places: shown, followsMap });
    return () => onFound({ places: [], followsMap: false });
  }, [shown, followsMap, onFound]);

  function pickFolder(id: number) {
    setFolderId(id);
    localStorage.setItem(memory, `${id}`);
  }

  let results = null;
  if (onlyNear) {
    results = (
      <Nothing
        image="yellow-ticket"
        title="무엇을 찾을지 적어 주세요"
        detail={
          <>
            ‘근처 커피숍’처럼 적으면
            <br />
            가까운 곳부터 찾아요.
          </>
        }
      />
    );
  } else if (failed === "first") {
    results = (
      <Nothing image="coral-map" title="검색이 안 돼요" detail="잠시 뒤에 다시 눌러 주세요. 지도에 직접 핀을 찍어도 돼요.">
        <PrimaryButton icon="refresh" onClick={retry} className="mt-4 h-12">
          다시 찾기
        </PrimaryButton>
        <PrimaryButton tone="outline" onClick={onPin} className="mt-0.5 h-12">
          <Image src="/images/icons/pin-plus.svg" alt="" width={18} height={18} />
          지도에 핀 찍기
        </PrimaryButton>
      </Nothing>
    );
  } else if (found && found.items.length > 0) {
    results = (
      <>
        <label className="flex h-9 shrink-0 items-center justify-between gap-3">
          <span className="shrink-0 text-label text-ink-soft">담을 폴더</span>
          <span className="relative flex min-w-0">
            <select
              value={folder.id}
              onChange={(event) => pickFolder(Number(event.target.value))}
              className="h-[38px] min-w-0 cursor-pointer appearance-none truncate rounded-full border border-line bg-white pr-8 pl-3.5 text-label font-bold field-sizing-content focus-visible:outline-2 focus-visible:outline-navy"
            >
              {folders.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <Image src="/images/icons/down.svg" alt="" width={15} height={15} className="pointer-events-none absolute top-[11.5px] right-[11px]" />
          </span>
        </label>
        <ul aria-label="검색 결과" className="flex flex-col gap-3">
          {found.items.map((place) => (
            <ResultCard
              key={place.publicPlaceId}
              roomId={roomId}
              folderId={folder.id}
              place={place}
              inRoom={added.has(place.publicPlaceId)}
              onChanged={onChanged}
            />
          ))}
        </ul>
        {failed === "more" && <WarningBox title="더 불러오지 못했어요" detail="잠시 뒤에 다시 눌러 주세요." />}
        {found.hasNext && (
          <button
            type="button"
            aria-disabled={loading}
            onClick={() => {
              if (failed) retry();
              else if (!loading) more();
            }}
            className="h-11 shrink-0 cursor-pointer rounded-[10px] bg-tile text-label font-bold text-ink-soft hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy aria-disabled:cursor-default"
          >
            {loading ? "불러오는 중…" : failed ? "다시 시도" : "더 보기"}
          </button>
        )}
        <p className="text-tag text-ink-faint">검색 결과 · 공공 자료</p>
      </>
    );
  } else if (loading) {
    results = <p className="pt-[22px] text-center text-body text-ink-soft">찾고 있어요…</p>;
  } else if (found) {
    results = (
      <Nothing image="yellow-ticket" title="검색 결과가 없습니다" detail="지도에 직접 핀을 찍어서 담을 수 있어요.">
        <PrimaryButton onClick={onPin} className="mt-4 h-12">
          <Image src="/images/icons/pin-plus.svg" alt="" width={18} height={18} className="brightness-0 invert" />
          지도에 핀 찍기
        </PrimaryButton>
      </Nothing>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-4 lg:pt-[18px]">
      <div className="flex h-14 items-center gap-1 px-1.5 lg:h-9 lg:px-3">
        <button
          type="button"
          aria-label="후보지로 돌아가기"
          onClick={onBack}
          className="flex size-11 cursor-pointer items-center justify-center rounded-[11px] hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy lg:size-9"
        >
          <Image src="/images/icons/back.svg" alt="" width={24} height={24} className="size-[23px] lg:size-5" />
        </button>
        <h2 id="places-title" className="text-panel font-bold">
          장소 찾기
        </h2>
      </div>

      <div className="flex flex-col gap-3 px-4 pt-2 lg:px-3 lg:pt-3">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            input.current?.blur(); // 휴대폰 자판을 내려 결과가 보이게 한다. 찾기는 적는 대로 된다
          }}
          className="flex h-[52px] shrink-0 items-center gap-[9px] rounded-[13px] border border-line bg-white pr-[9px] pl-4 focus-within:border-2 focus-within:border-navy focus-within:pr-2 focus-within:pl-[15px]"
        >
          <Image src="/images/icons/search.svg" alt="" width={19} height={19} />
          <input
            ref={input}
            autoFocus
            aria-label="장소 이름"
            placeholder="장소 이름"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={50}
            value={text}
            onChange={(event) => type(event.target.value)}
            className="h-full min-w-0 flex-1 text-body outline-none placeholder:text-ink-faint"
          />
          {text && (
            <button
              type="button"
              aria-label="지우기"
              onClick={() => {
                type("");
                input.current?.focus();
              }}
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[11px] hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy"
            >
              <Image src="/images/icons/close.svg" alt="" width={18} height={18} className="size-[17px]" />
            </button>
          )}
        </form>
        <div role="status" className="sr-only">
          {onlyNear && "무엇을 찾을지 적어 주세요"}
          {!loading && !failed && found && (found.items.length ? `${found.items.length}곳을 찾았어요` : "검색 결과가 없습니다")}
        </div>
        {results}
      </div>
    </div>
  );
}

type NothingProps = { image: string; title: string; detail?: ReactNode; children?: ReactNode };

function Nothing({ image, title, detail, children }: NothingProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 pt-[22px] text-center">
      <Image src={`/images/${image}.svg`} alt="" width={110} height={118} className="mb-3.5 h-[118px] w-auto" />
      <p className="text-panel font-bold text-ink-strong">{title}</p>
      {detail && <p className="text-body break-keep text-ink-soft">{detail}</p>}
      {children}
    </div>
  );
}
