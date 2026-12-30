import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { Place } from "@/entities/place";
import { filterText, isShown, SHOW_ALL, type PlanFilter } from "@/entities/plan-item";
import { canEdit, type RoomState } from "@/entities/room";
import { useDeleteFolder } from "@/features/create-folder";
import { DeleteRoomDialog, PeriodDialog, RoomSettingsDialog } from "@/features/edit-room";
import { EditPlaceDialog, useDeletePlace, useMovePlace } from "@/features/manage-place";
import { TagDialog, useTags } from "@/features/manage-tag";
import { RequestEditButton, useRequestEdit } from "@/features/request-edit";
import { useUndo } from "@/features/undo";
import { firstDay, tripDates, tripText, type SaveStatus } from "@/shared/lib";
import { PrimaryButton, SaveSign, Toast } from "@/shared/ui";
import { ChangeLog } from "@/widgets/change-log";
import { DayPlan } from "@/widgets/day-plan";
import { PlaceList, PlaceSearch, type PlaceSearchHandle, type SearchResult } from "@/widgets/place-folders";
import { RoomMap, type RoomMapHandle } from "@/widgets/room-map";
import { CreatedDialog, InviteDialog, OnlineMembers } from "@/widgets/room-members";
import { useDropPlace } from "../model/use-drop-place";
import { CardDrag } from "./card-drag";

type View = "map" | "plan" | "places";

type Props = { state: RoomState; justCreated: boolean; onReload: () => void };

/** 불러온 회의실. 넓은 화면은 세 칸을 나란히, 좁은 화면은 하나씩 보여 준다. */
export function OpenRoom({ state: loaded, justCreated, onReload }: Props) {
  const { state, onMade, onRemoved } = useTags(loaded);
  const { room, tags, members, myMemberId, editRequests, myEditRequest } = state;
  const editable = canEdit(state);
  const owner = members.find(({ role }) => role === "OWNER");
  // 방장이 만든 직후의 주소를 그대로 보내면 다른 일행도 연다
  const [dialog, setDialog] = useState(justCreated && owner?.id === myMemberId ? "created" : "none");
  const [view, setView] = useState<View>("plan");
  const [search, setSearch] = useState<"never" | "open" | "closed">("never");
  const [found, setFound] = useState<SearchResult>({ places: [], followsMap: false });
  const [picked, setPicked] = useState<number>();
  const [wanted, setWanted] = useState(SHOW_ALL); // 골라 보는 날짜와 태그
  const [aim, setAim] = useState<{ placeId: number }>(); // 누른 핀. 다시 누르면 새 값이라 목록이 다시 따라간다
  const [pinning, setPinning] = useState(false); // 지도에 직접 핀을 찍는 중
  const [logOpen, setLogOpen] = useState(false); // 변경 기록
  const pinButton = useRef<HTMLButtonElement>(null);
  const map = useRef<RoomMapHandle>(null);
  const placeSearch = useRef<PlaceSearchHandle>(null);
  const { notices, undoing } = useUndo({ roomId: room.id, onChanged: onReload });
  const { onToast } = notices;
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [roomStatus, setRoomStatus] = useState<SaveStatus>("idle"); // 이름과 설명
  const asking = useRequestEdit({ roomId: room.id, editable, mine: myEditRequest, owner: owner?.nickname, onToast });
  const dates = tripDates(room);
  const [editing, setEditing] = useState<Place>(); // 이름과 설명, 태그를 고치는 후보지. 열 때의 것
  const [placeStatus, setPlaceStatus] = useState<SaveStatus>("idle");
  const { state: moved, saving: movingPlace, move: movePlace, movePin } = useMovePlace({ state, onToast, onChanged: onReload });
  const { state: kept, deleting: deletingFolder, remove: removeFolder } = useDeleteFolder({ state: moved, onToast, onChanged: onReload });
  const { places, planItems, deleting, remove } = useDeletePlace({ state: kept, onToast, onChanged: onReload });
  const { items, saving, drop } = useDropPlace({ state: { ...state, places, planItems }, onToast, onChanged: onReload });
  const statuses = [saveStatus, roomStatus, placeStatus];
  let shownStatus: "saving" | "saved" | "failed" = "saved";
  if (saving || movingPlace || deleting || deletingFolder || undoing || statuses.includes("saving")) shownStatus = "saving";
  if (statuses.includes("failed")) shownStatus = "failed";
  // 다른 사람이 기간을 줄여 고른 날이 없어지면 마지막 날을 고른다
  const day = Math.min(picked ?? firstDay(dates), dates.length);

  // 다른 사람이 그 날이나 태그를 없애면 그 조건은 푼다. 그대로면 같은 값을 써서 지도가 움직이지 않는다
  const dayGone = typeof wanted.day === "number" && wanted.day > dates.length;
  const tagGone = wanted.tagId !== undefined && !tags.some(({ id }) => id === wanted.tagId);
  if (dayGone || tagGone) setWanted({ day: dayGone ? "all" : wanted.day, tagId: tagGone ? undefined : wanted.tagId });
  const shownPlaces = places.filter((place) => isShown(wanted, place, planItems));
  const edited = places.find(({ id }) => id === editing?.id);
  const inPlan = planItems.some(({ placeId, dayNumber }) => placeId === aim?.placeId && dayNumber !== null);

  function filterBy(filter: PlanFilter) {
    if (typeof filter.day === "number") setPicked(filter.day);
    setWanted(filter);
    setAim(undefined);
  }

  function dropInFolder(placeId: number, folderId: number) {
    const place = places.find(({ id }) => id === placeId);
    const folder = kept.folders.find(({ id }) => id === folderId);
    if (place && folder && place.folderId !== folderId) movePlace(place, folder); // 끄는 사이 다른 사람이 지웠거나 먼저 옮겼을 수 있다
  }

  function showInList() {
    // 검색 결과의 핀은 고른 조건과 상관없이 보인다. 목록에서 숨은 곳이면 조건을 푼다
    if (!shownPlaces.some(({ id }) => id === aim?.placeId)) setWanted(SHOW_ALL);
    setView(inPlan ? "plan" : "places");
    if (!inPlan) setSearch("closed");
    setAim(aim && { ...aim });
  }

  /** 찍는 동안 담은 곳이 모두 보이게 조건을 푼다. */
  function startPin() {
    setSearch((now) => (now === "open" ? "closed" : now));
    setView("map");
    if (pinning) return;
    filterBy(SHOW_ALL);
    setPinning(true);
  }

  function stopPin() {
    setPinning(false);
    pinButton.current?.focus();
  }

  function openInvite() {
    setDialog("invite");
    onReload(); // 그사이 들어온 일행이 있을 수 있다
  }

  const tagDialog: ComponentProps<typeof EditPlaceDialog>["tagDialog"] = ({ onPick, onClose }) => (
    <TagDialog
      roomId={room.id}
      tags={tags}
      places={places}
      onMade={(tag, version) => {
        onMade(tag, version);
        onPick(tag.id);
      }}
      onRemoved={onRemoved}
      onChanged={onReload}
      onClose={onClose}
    />
  );

  const closeDialog = () => setDialog("none");

  function closeCreated() {
    setDialog("none");
    window.history.replaceState(null, "", `/rooms/${room.id}`); // 새로 고쳐도 다시 뜨지 않게 한다
  }

  const searching = editable && search === "open";
  // 좁은 화면에서는 장소 찾기와 변경 기록이 한 화면을 다 쓴다
  const top = logOpen || (searching && view === "places") ? "max-lg:hidden" : "";
  const panel = (name: View) => (view === name && !logOpen ? "" : "max-lg:hidden");
  const logButton = { open: logOpen, onToggle: () => setLogOpen(!logOpen) };

  return (
    <div className="flex h-dvh flex-col bg-white">
      <header
        className={`flex h-[60px] shrink-0 items-center pl-1.5 ${editable ? "pr-3" : "pr-4"} lg:h-[77px] lg:gap-[18px] lg:border-b lg:border-line lg:pr-6 lg:pl-8 ${top}`}
      >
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
          <div className="flex items-center gap-1">
            <h1 className="truncate text-card font-bold lg:text-panel">{room.name}</h1>
            {editable && (
              <button
                type="button"
                aria-label="회의실 이름 고치기"
                onClick={() => setDialog("settings")}
                className="flex size-[29px] shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy max-lg:hidden"
              >
                <Image src="/images/icons/pencil.svg" alt="" width={15} height={15} />
              </button>
            )}
          </div>
          <p className="truncate text-tag text-ink-soft lg:text-caption">{tripText(room)}</p>
        </div>
        {editable && (
          // 좁은 화면에서는 자리가 모자라 저장됐을 때는 숨긴다
          <div
            className={`ml-2 flex h-[30px] shrink-0 items-center rounded-lg px-2.5 lg:ml-0 ${shownStatus === "failed" ? "bg-danger-soft" : "bg-tile"} ${shownStatus === "saved" ? "max-lg:hidden" : ""}`}
          >
            <SaveSign status={shownStatus} textClass="max-sm:sr-only" />
          </div>
        )}
        {!editable && (
          <p className="ml-2 flex h-[30px] shrink-0 items-center gap-1.5 rounded-lg bg-tile px-2.5 text-caption font-bold text-ink-soft lg:ml-0">
            <Image src="/images/icons/eye.svg" alt="" width={15} height={15} />
            <span>
              보기만<span className="max-sm:sr-only"> 할 수 있어요</span>
            </span>
          </p>
        )}
        <div className="ml-2 flex shrink-0 items-center gap-2.5 lg:ml-auto">
          <LogButton {...logButton} className="size-10 rounded-[11px] max-lg:hidden" />
          <OnlineMembers {...state} />
        </div>
        {!editable && <RequestEditButton asking={asking} className="h-11 max-lg:hidden" />}
        <PrimaryButton
          icon="link"
          onClick={openInvite}
          className={`relative ml-2.5 h-11 max-lg:w-11 max-lg:gap-0 max-lg:px-0 lg:ml-0 max-lg:[&>img]:size-5 ${editable ? "" : "lg:w-11 lg:gap-0 lg:px-0 lg:[&>img]:size-5"}`}
        >
          <span className={editable ? "max-lg:sr-only" : "sr-only"}>초대하기</span>
          {editRequests.length > 0 && (
            <span className="absolute -top-2 -right-2 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-danger px-1 text-caption font-bold text-white ring-2 ring-white">
              <span className="sr-only">, 편집 권한 요청 </span>
              {editRequests.length}
              <span className="sr-only">개</span>
            </span>
          )}
        </PrimaryButton>
        {editable && (
          <button
            type="button"
            aria-label="회의실 설정"
            onClick={() => setDialog("settings")}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:-ml-2 lg:bg-navy lg:hover:brightness-125"
          >
            <Image src="/images/icons/dots.svg" alt="" width={20} height={20} className="lg:hidden" />
            <Image src="/images/icons/settings-white.svg" alt="" width={19} height={19} className="max-lg:hidden" />
          </button>
        )}
      </header>

      <div className={`flex gap-2 border-b border-line px-4 pt-1 pb-2 lg:hidden ${top}`}>
        <div role="group" aria-label="보기 고르기" className="flex h-11 min-w-0 flex-1 rounded-xl bg-tile p-1">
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
        <LogButton {...logButton} className="size-11 rounded-xl" />
      </div>

      <main className="relative flex min-h-0 flex-1">
        <CardDrag places={places} tags={tags} planItems={planItems} onDropPlace={drop} onDropFolder={dropInFolder}>
          <section
            aria-labelledby="places-title"
            className={`w-full shrink-0 border-line lg:w-[300px] lg:border-r ${panel("places")}`}
          >
            {searching ? (
              <PlaceSearch
                ref={placeSearch}
                roomId={room.id}
                folders={kept.folders}
                places={places}
                onBack={() => setSearch("closed")}
                onPin={startPin}
                look={() => map.current?.searchArea()}
                onFound={setFound}
                onChanged={onReload}
              />
            ) : (
              <PlaceList
                roomId={room.id}
                folders={kept.folders}
                tags={tags}
                places={shownPlaces}
                allPlaces={places}
                note={filterText(wanted.day, tags.find(({ id }) => id === wanted.tagId)?.name)}
                aim={inPlan ? undefined : aim}
                dates={dates}
                planItems={planItems}
                editable={editable}
                backFromSearch={search === "closed"}
                onSearch={() => setSearch("open")}
                pinning={pinning}
                onPin={startPin}
                pinButton={pinButton}
                onEdit={setEditing}
                onMove={movePlace}
                onDelete={remove}
                onDeleteFolder={removeFolder}
                onToast={onToast}
                onChanged={onReload}
              />
            )}
          </section>

          <section
            aria-labelledby="plan-title"
            className={`relative w-full shrink-0 lg:w-[372px] ${panel("plan")}`}
          >
            <DayPlan
              roomId={room.id}
              version={state.version}
              dates={dates}
              items={items}
              places={places}
              tags={tags}
              day={day}
              filter={wanted}
              aim={aim}
              editable={editable}
              onPickDay={setPicked}
              onEditDates={() => setDialog("period")}
              onToast={onToast}
              onSaveStatus={setSaveStatus}
              onChanged={onReload}
            />
          </section>

          <section aria-label="지도" className={`min-w-0 flex-1 ${panel("map")}`}>
            <RoomMap
              ref={map}
              roomId={room.id}
              tags={tags}
              places={places}
              planItems={planItems}
              dates={dates}
              day={day}
              found={found.places}
              searching={searching}
              filter={wanted}
              chosen={aim?.placeId}
              editable={editable}
              onFilter={filterBy}
              onChoose={(placeId) => setAim(placeId === undefined ? undefined : { placeId })}
              onEdit={setEditing}
              onMovePin={movePin}
              onShowInList={showInList}
              onSearchHere={found.followsMap ? (area) => placeSearch.current?.searchHere(area) : undefined}
              pinning={pinning && editable}
              tagDialog={tagDialog}
              onPinned={(name) => {
                stopPin();
                setWanted(SHOW_ALL); // 그사이 고른 조건 때문에 방금 넣은 곳이 숨지 않게 한다
                onToast({ text: `${name} · 후보지에 넣었어요` });
              }}
              onStopPin={stopPin}
              onToast={onToast}
              onChanged={onReload}
            />
          </section>
        </CardDrag>
        {logOpen && (
          <ChangeLog roomId={room.id} version={state.version} members={members} onClose={() => setLogOpen(false)} />
        )}
      </main>

      {/* 좁은 화면에서는 알림이 아래의 요청 칸을 가리지 않게 그 위로 올린다. translate를 쓰면 안의 fixed가 이 자리를 기준으로 놓인다 */}
      <div className={editable || logOpen ? "" : "max-lg:translate-y-5"}>
        <Toast {...notices} />
      </div>
      {!editable && (
        <div className={`shrink-0 border-t border-line bg-white px-4 pt-3.5 pb-11 lg:hidden ${logOpen ? "max-lg:hidden" : ""}`}>
          <RequestEditButton asking={asking} again="편집 권한 다시 요청" className="h-[54px] w-full" />
        </div>
      )}
      {dialog === "created" && <CreatedDialog room={room} onClose={closeCreated} />}
      {/* 보기만 하게 됐어도 저장하지 못한 글이 있으면 창을 닫지 않는다 */}
      {editing && (editable || placeStatus === "saving" || placeStatus === "failed") && (
        <EditPlaceDialog
          key={editing.id}
          roomId={room.id}
          version={state.version}
          place={edited ?? editing}
          tags={tags}
          gone={!edited}
          tagDialog={tagDialog}
          onStatus={setPlaceStatus}
          onChanged={onReload}
          onClose={() => setEditing(undefined)}
        />
      )}
      {dialog === "settings" && (editable || roomStatus === "saving" || roomStatus === "failed") && (
        <RoomSettingsDialog
          key="settings"
          version={state.version}
          room={room}
          onStatus={setRoomStatus}
          onToast={onToast}
          onChanged={onReload}
          onPeriod={() => setDialog("settings-period")}
          onDelete={owner?.id === myMemberId ? () => setDialog("delete") : undefined}
          onClose={closeDialog}
        />
      )}
      {(dialog === "period" || dialog === "settings-period") && editable && (
        <PeriodDialog
          key="period"
          roomId={room.id}
          saved={room}
          items={items}
          onToast={onToast}
          onChanged={onReload}
          onSaved={closeDialog}
          onClose={() => setDialog(dialog === "settings-period" ? "settings" : "none")}
        />
      )}
      {dialog === "delete" && (
        <DeleteRoomDialog room={room} others={members.length - 1} onChanged={onReload} onClose={() => setDialog("settings")} />
      )}
      {dialog === "invite" && (
        <InviteDialog
          roomId={room.id}
          version={state.version}
          members={members}
          editRequests={editRequests}
          myMemberId={myMemberId}
          onClose={closeDialog}
          onlineMemberIds={state.onlineMemberIds}
          onChanged={onReload}
        />
      )}
    </div>
  );
}

type LogButtonProps = { open: boolean; onToggle: () => void; className: string };

const LogButton = ({ open, onToggle, className }: LogButtonProps) => (
  <button
    type="button"
    aria-label="변경 기록"
    aria-expanded={open}
    onClick={onToggle}
    className={`flex shrink-0 cursor-pointer items-center justify-center bg-tile hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy ${className}`}
  >
    <Image src="/images/icons/history.svg" alt="" width={20} height={20} />
  </button>
);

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
