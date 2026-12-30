"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { PlaceCard, PlaceDialog, type Folder, type Place, type Tag } from "@/entities/place";
import { dayName, daysText, type DragCard, type PlanItem } from "@/entities/plan-item";
import { AddToPlanDialog } from "@/features/add-to-plan";
import { DeleteFolderDialog, FolderDialog } from "@/features/create-folder";
import { MovePlaceDialog } from "@/features/manage-place";
import { GRIP, GripIcon, MenuButton, PrimaryButton, useGrab, type ToastContent } from "@/shared/ui";

type Props = {
  roomId: number;
  folders: Folder[];
  tags: Tag[];
  /** 보일 후보지. 지도에서 날짜나 태그를 고르면 일부만 온다. */
  places: Place[];
  /** 고른 조건과 상관없이 모든 후보지. 폴더를 지울 때 몇 곳이 함께 지워지는지 센다. */
  allPlaces: Place[];
  /** 골라 보는 중이라고 알리는 글 */
  note?: string;
  /** 지도에서 누른 곳. 값이 바뀔 때마다 그 카드가 보이게 옮긴다. */
  aim?: { placeId: number };
  /** 여행하는 날들. 정하지 않았으면 비어 있다. */
  dates: string[];
  planItems: PlanItem[];
  editable: boolean;
  /** 장소 찾기에서 돌아왔으면 그 버튼에 초점을 돌려준다. */
  backFromSearch: boolean;
  onSearch: () => void;
  /** 직접 핀을 찍는 중이다. */
  pinning: boolean;
  /** 지도에 직접 핀을 찍으러 간다. */
  onPin: () => void;
  pinButton: Ref<HTMLButtonElement>;
  /** 이름과 설명, 태그를 고치는 창을 연다. */
  onEdit: (place: Place) => void;
  /** 부르자마자 `places`와 `allPlaces`에서 폴더가 바뀌어야 한다. */
  onMove: (place: Place, folder: Folder) => void;
  /** 묻지 않고 바로 지운다. 부르자마자 `places`에서 빠져야 한다. */
  onDelete: (place: Place) => void;
  /** 안의 후보지와 함께 지운다. 부르자마자 `folders`와 `places`에서 빠져야 한다. */
  onDeleteFolder: (folder: Folder) => void;
  onToast: (toast?: ToastContent) => void;
  /** 폴더를 바꾸거나 날짜에 담았다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 후보지 칸. 폴더를 고르면 그 폴더에 담은 곳만 보인다. */
export function PlaceList(props: Props) {
  const { roomId, folders, tags, places, allPlaces, note, aim, dates, planItems, editable, backFromSearch } = props;
  const { onSearch, pinning, onPin, pinButton, onEdit, onMove, onDelete, onDeleteFolder, onToast, onChanged } = props;
  const list = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number>();
  const [dialog, setDialog] = useState<{ folder?: Folder }>(); // folder가 있으면 이름 바꾸기, 없으면 새 폴더
  const [asking, setAsking] = useState<number>(); // 후보지가 들어 있어 지울지 묻고 있는 폴더
  const [planning, setPlanning] = useState<number>(); // 날짜에 담으려고 고른 후보지
  const [detail, setDetail] = useState<number>(); // 자세히 보는 후보지
  const [moving, setMoving] = useState<{ placeId: number; first?: number }>(); // 다른 폴더로 옮기려고 고른 후보지. first는 방금 만든 폴더
  // 디자인처럼 기본 폴더는 따로 보이지 않는다. 거기 담은 곳은 전체에서 본다
  const made = folders.filter(({ isDefault }) => !isDefault);
  const folder = made.find(({ id }) => id === picked); // 폴더가 지워지면 전체로 돌아간다
  const shown = folder ? places.filter(({ folderId }) => folderId === folder.id) : places;

  // 다른 폴더를 보고 있어도 누른 곳이 보이게 전체로 바꾼다
  const [lastAim, setLastAim] = useState<typeof aim>();
  if (aim !== lastAim) {
    setLastAim(aim);
    if (aim && !shown.some(({ id }) => id === aim.placeId)) setPicked(undefined);
  }
  useEffect(() => {
    if (aim) list.current?.querySelector(`[data-place="${aim.placeId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [aim]);

  /** 지우거나 옮겨서 누른 카드가 사라지면 옆 카드로, 남은 카드가 없으면 첫 버튼으로 초점을 옮긴다. */
  function actAndFocus({ id }: Place, act: () => void) {
    const index = shown.findIndex((place) => place.id === id);
    const next = shown[index + 1] ?? shown[index - 1];
    flushSync(act);
    if (list.current?.querySelector(`[data-place="${id}"]`)) return;
    list.current?.querySelector<HTMLElement>(next ? `[data-place="${next.id}"] [aria-haspopup]` : "button")?.focus();
  }

  const countIn = (folderId: number) => allPlaces.filter((place) => place.folderId === folderId).length;

  /** 후보지가 들어 있으면 먼저 묻는다. */
  function askOrDelete(folder: Folder) {
    if (countIn(folder.id) > 0) {
      setDialog(undefined);
      setAsking(folder.id);
    } else deleteFolder(folder);
  }

  /** 누른 폴더 버튼이 사라지므로 「전체」로 초점을 옮긴다. */
  function deleteFolder(folder: Folder) {
    flushSync(() => {
      setDialog(undefined);
      setAsking(undefined);
      setPicked(undefined); // 지우지 못해 폴더가 다시 나타나도 전체를 보인다
      onDeleteFolder(folder);
    });
    list.current?.querySelector<HTMLElement>("[data-all]")?.focus();
  }

  const doomed = editable && made.find(({ id }) => id === asking);
  if (asking && !doomed) setAsking(undefined); // 그사이 다른 사람이 지웠다
  // 그사이 지워지면 창도 닫힌다
  const planned = editable && allPlaces.find(({ id }) => id === planning);
  const seen = allPlaces.find(({ id }) => id === detail);
  const moved = editable && allPlaces.find(({ id }) => id === moving?.placeId);
  // 되돌려졌을 때 하던 일 위로 다시 뜨지 않게 한다
  if (planning && !planned) setPlanning(undefined);
  if (detail && !seen) setDetail(undefined);
  if (moving && !moved) setMoving(undefined);

  return (
    <div ref={list} className="flex h-full flex-col gap-[11px] overflow-y-auto px-4 pt-3.5 pb-10 lg:gap-3 lg:px-3 lg:pt-[18px] lg:pb-6">
      <div className="flex min-h-[34px] shrink-0 items-center gap-[7px] max-lg:sr-only">
        <h2 id="places-title" className="text-panel font-bold">
          후보지
        </h2>
        <span className="rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">{places.length}</span>
      </div>

      {editable && (
        <div className="flex shrink-0 gap-[9px] lg:gap-2">
          <button
            type="button"
            autoFocus={backFromSearch}
            onClick={onSearch}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-xl bg-navy-soft text-body font-bold text-navy hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy lg:h-[42px] lg:gap-1.5 lg:rounded-[11px] lg:text-label"
          >
            <Image src="/images/icons/search-navy.svg" alt="" width={18} height={18} />
            장소 검색
          </button>
          <button
            ref={pinButton}
            type="button"
            aria-label="직접 핀 찍기"
            aria-pressed={pinning}
            onClick={onPin}
            className="flex h-12 w-[82px] cursor-pointer items-center justify-center gap-[5px] rounded-xl border border-line text-label font-bold hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy lg:h-[42px] lg:w-[75px] lg:rounded-[11px]"
          >
            <Image src="/images/icons/plus-ink.svg" alt="" width={16} height={16} />
            직접
          </button>
        </div>
      )}

      {(editable || made.length > 0) && (
        <div role="group" aria-label="폴더" className="flex shrink-0 flex-wrap items-center gap-[7px] lg:gap-1.5">
          <button type="button" data-all aria-pressed={!folder} onClick={() => setPicked(undefined)} className={chip(!folder)}>
            전체
          </button>
          {made.map(({ id, name }) => {
            const chosen = id === folder?.id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={chosen}
                title={chosen && editable ? "한 번 더 누르면 이름을 바꿀 수 있어요" : undefined}
                onClick={() => {
                  if (!chosen) setPicked(id);
                  else if (editable) setDialog({ folder });
                }}
                className={chip(chosen)}
              >
                <Image src={`/images/icons/${chosen ? "folder-white" : "folder"}.svg`} alt="" width={13} height={13} className="size-[15px] shrink-0 lg:size-[13px]" />
                <span className="truncate">{name}</span>
              </button>
            );
          })}
          {editable && (
            <button
              type="button"
              aria-label="새 폴더 만들기"
              onClick={() => setDialog({})}
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-tile hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:size-8"
            >
              <Image src="/images/icons/plus-soft.svg" alt="" width={15} height={15} />
            </button>
          )}
        </div>
      )}

      {shown.length === 0 && (
        <div className="flex flex-col items-center gap-2.5 rounded-[14px] border border-dashed border-ink-faint/50 px-3.5 py-[26px] text-center">
          <Image src="/images/yellow-ticket.svg" alt="" width={92} height={98} />
          <p className="text-body font-bold">{places.length < allPlaces.length ? "고른 조건에 맞는 곳이 없어요" : folder ? "아직 담은 곳이 없어요" : "가고 싶은 곳을 모아 보세요"}</p>
        </div>
      )}
      {shown.length > 0 && (
        <ul aria-label="담은 곳" className="flex flex-col gap-[11px] lg:gap-3">
          {shown.map((place) => (
            <PlaceRow
              key={place.id}
              editable={editable}
              place={place}
              tag={tags.find(({ id }) => id === place.tagId)}
              chosen={place.id === aim?.placeId}
              days={daysText(planItems, place.id)}
              onOpen={() => setDetail(place.id)}
              menu={
                // 한계: 디자인의 「지도에서 보기」는 아직 없다.
                editable && (
                  <MenuButton
                    label={`${place.name} 메뉴`}
                    side="right"
                    below={60}
                    items={[
                      { label: "날짜에 담기", icon: "calendar-navy", onPick: () => setPlanning(place.id) },
                      { label: "다른 폴더로 옮기기", icon: "folder", onPick: () => setMoving({ placeId: place.id }) },
                      { label: "고치기", icon: "pencil", onPick: () => onEdit(place) },
                      {
                        label: "지우기",
                        icon: "trash",
                        detail: planItems.some(({ placeId }) => placeId === place.id) ? "일정에서도 함께 빠져요" : undefined,
                        danger: true,
                        onPick: () => actAndFocus(place, () => onDelete(place)),
                      },
                    ]}
                    className="relative -my-3 -mr-[9px] -ml-2 w-9"
                  />
                )
              }
            />
          ))}
        </ul>
      )}
      {note && <p className="text-caption text-ink-soft">{note}</p>}

      {seen && (
        <PlaceDialog
          place={seen}
          tag={tags.find(({ id }) => id === seen.tagId)}
          folder={folders.find(({ id }) => id === seen.folderId)}
          days={daysText(planItems, seen.id)}
          onClose={() => setDetail(undefined)}
        >
          {editable && (
            <>
              <PrimaryButton
                icon="calendar-white"
                onClick={() => {
                  setDetail(undefined);
                  setPlanning(seen.id);
                }}
                className="h-[52px] w-full"
              >
                날짜에 담기
              </PrimaryButton>
              <div className="flex shrink-0 gap-[9px]">
                <PrimaryButton
                  tone="outline"
                  icon="pencil-ink"
                  onClick={() => {
                    setDetail(undefined);
                    onEdit(seen);
                  }}
                  className="h-[52px] flex-1"
                >
                  고치기
                </PrimaryButton>
                <PrimaryButton
                  tone="danger"
                  icon="trash"
                  onClick={() =>
                    actAndFocus(seen, () => {
                      setDetail(undefined);
                      onDelete(seen);
                    })
                  }
                  className="h-[52px] flex-1"
                >
                  지우기
                </PrimaryButton>
              </div>
            </>
          )}
        </PlaceDialog>
      )}
      {moved && !dialog && (
        <MovePlaceDialog
          place={moved}
          folders={folders}
          countIn={countIn}
          first={moving?.first}
          onNewFolder={() => setDialog({})}
          onMove={(folder) =>
            actAndFocus(moved, () => {
              setMoving(undefined);
              onMove(moved, folder);
            })
          }
          onClose={() => setMoving(undefined)}
        />
      )}
      {planned && (
        <AddToPlanDialog
          roomId={roomId}
          place={planned}
          dates={dates}
          items={planItems}
          onClose={() => setPlanning(undefined)}
          onAdded={(day) => {
            setPlanning(undefined);
            onToast({ text: `${planned.name} · ${dayName(day)}에 담았어요` });
          }}
          onChanged={onChanged}
        />
      )}
      {dialog && (
        <FolderDialog
          roomId={roomId}
          folder={dialog.folder}
          onClose={() => setDialog(undefined)}
          onSaved={(id) => {
            setDialog(undefined);
            if (moving) setMoving({ ...moving, first: id });
            else setPicked(id);
            onChanged();
          }}
          onDelete={dialog.folder && (() => askOrDelete(dialog.folder!))}
        />
      )}
      {doomed && (
        <DeleteFolderDialog
          name={doomed.name}
          count={countIn(doomed.id)}
          onClose={() => setAsking(undefined)}
          onDelete={() => deleteFolder(doomed)}
        />
      )}
    </div>
  );
}

type RowProps = { place: Place; tag?: Tag; days: string; chosen: boolean; editable: boolean; menu: ReactNode; onOpen: () => void };

/** 후보지 카드 한 줄. 누르면 자세히 보고, 넓은 화면에서는 끌어서 일정에 담는다. */
function PlaceRow({ place, tag, days, chosen, editable, menu, onOpen }: RowProps) {
  const { card, grip, isDragging } = useGrab(`place-${place.id}`, { placeId: place.id } satisfies DragCard, !editable);
  // 한계: 좁은 화면에서는 일정이 같이 보이지 않아 손잡이를 숨긴다. 폴더로 끌어 옮기는 36번 이슈에서 보이게 한다
  return (
    <li data-place={place.id} {...card} className={editable ? "select-none" : ""}>
      <PlaceCard
        place={place}
        tag={tag}
        days={days}
        look={isDragging ? "left" : chosen ? "chosen" : "plain"}
        grip={
          editable && (
            <span {...grip} className={`${GRIP} relative z-1 -mr-2 w-8 max-lg:hidden`}>
              <GripIcon />
            </span>
          )
        }
        menu={menu}
        onOpen={onOpen}
      />
    </li>
  );
}

const chip = (chosen: boolean) =>
  `flex h-10 max-w-full min-w-0 cursor-pointer items-center gap-[5px] rounded-full px-[15px] text-label font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:h-8 lg:px-3 lg:text-caption ${chosen ? "bg-navy text-white" : "bg-tile text-ink-soft hover:brightness-95"}`;
