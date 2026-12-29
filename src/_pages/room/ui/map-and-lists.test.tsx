import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomMap } from "@/widgets/room-map";
import type { RoomState } from "@/entities/room";
import { OpenRoom } from "./open-room";

/** 지도 대신 쓰는 단추들. 지도는 room-map의 테스트에서 본다. */
vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ filter, onFilter, onChoose, onShowInList, pinning, onPinned, onStopPin }: ComponentProps<typeof RoomMap>) => (
    <>
      <button onClick={() => onFilter({ ...filter, day: 2 })}>둘째 날만</button>
      <button onClick={() => onFilter({ ...filter, day: null })}>후보지만</button>
      <button onClick={() => onFilter({ ...filter, tagId: 22 })}>음식점만</button>
      <button onClick={() => onFilter({ day: "all" })}>모두</button>
      {[1, 2, 3].map((id) => (
        <button key={id} onClick={() => onChoose(id)}>{`핀 ${id}`}</button>
      ))}
      <button onClick={onShowInList}>목록에서</button>
      {pinning && (
        <>
          <button onClick={() => onPinned("빵집")}>넣음</button>
          <button onClick={onStopPin}>그만</button>
        </>
      )}
    </>
  ),
}));

const scrolled: string[] = [];
beforeEach(() => {
  scrolled.length = 0;
  Element.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolled.push(this.dataset.item ? `일정 ${this.dataset.item}` : `후보지 ${this.dataset.place}`);
  };
});

const place = (id: number, name: string, tagId: number, folderId = 11) => ({
  id, name, tagId, folderId, address: null, latitude: 33, longitude: 126, description: null, source: "MANUAL",
  publicPlaceId: null, createdByNickname: "영희",
});
const item = (id: number, placeId: number, dayNumber: number, position: number) => ({
  id, placeId, dayNumber, position, startTime: null, memo: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [{ id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" }],
  room: { id: 7, name: "제주", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본 폴더", isDefault: true }, { id: 12, name: "바다", isDefault: false }],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }, { id: 22, name: "음식점", code: "FOOD" }],
  places: [place(1, "성산일출봉", 21), place(2, "해녀의 집", 22), place(3, "쇠소깍", 21)],
  planItems: [item(41, 1, 1, 0), item(42, 2, 1, 1), item(43, 1, 2, 0)],
} as unknown as RoomState;

const open = (changed: Partial<RoomState> = {}) =>
  render(<OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={vi.fn()} />);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const plan = () => screen.getByRole("region", { name: "일정" });
const days = () => within(plan()).getAllByRole("button", { name: /일차/ }).map((day) => day.textContent!.slice(0, 3));
const candidates = () =>
  [...document.querySelectorAll("[data-place] p:first-child")].map((name) => name.textContent).filter((name) => /봉|집|깍/.test(name!));

test("날짜를 고르면 일정과 후보지에도 그날만 남고, 전체로 돌아온다", async () => {
  open();
  await press("둘째 날만");
  expect(days()).toEqual(["2일차"]);
  expect(candidates()).toEqual(["성산일출봉"]);
  expect(plan()).toHaveTextContent("‘2일차’만 보고 있어요.");
  await press("모두");
  expect(days()).toEqual(["1일차", "2일차", "3일차"]);
  expect(candidates()).toHaveLength(3);
});

test("태그를 고르면 그 태그만 남고, 순서 번호는 그날의 것 그대로다", async () => {
  open();
  await press("음식점만");
  expect(days()).toEqual(["1일차"]);
  expect(within(plan()).getByRole("listitem")).toHaveTextContent("2해녀의 집");
  expect(plan()).toHaveTextContent("다른 날에는 음식점이 없어요.");
  expect(candidates()).toEqual(["해녀의 집"]);
  await press("후보지만");
  expect(screen.getByText("고른 조건에 맞는 곳이 없어요")).toBeInTheDocument();
});

test("핀을 누르면 첫 날짜의 항목으로, 골라 보는 날이 있으면 그날의 항목으로 간다", async () => {
  open();
  await press("핀 1");
  await press("둘째 날만");
  await press("핀 1");
  expect(scrolled).toEqual(["일정 41", "일정 43"]);
});

test("담지 않은 곳의 핀을 누르면 다른 폴더를 보고 있어도 후보지 카드로 간다", async () => {
  open();
  await press("바다");
  await press("핀 3");
  expect(scrolled).toEqual(["후보지 3"]);
  expect(candidates()).toHaveLength(3);
});

test("좁은 화면에서 목록에서 보기를 누르면 그 칸으로 바꾸고 다시 찾아간다", async () => {
  open();
  await press("핀 3");
  await press("목록에서");
  expect(within(screen.getByRole("group", { name: "보기 고르기" })).getByRole("button", { pressed: true })).toHaveTextContent("후보지");
  await press("핀 2");
  await press("목록에서");
  expect(within(screen.getByRole("group", { name: "보기 고르기" })).getByRole("button", { pressed: true })).toHaveTextContent("일정");
  expect(scrolled).toEqual(["후보지 3", "후보지 3", "일정 42", "일정 42"]);
});

test("고른 조건에 맞지 않는 핀에서 목록에서 보기를 누르면 조건을 풀고 찾아간다", async () => {
  open();
  await press("둘째 날만");
  await press("핀 2"); // 검색하는 동안에는 조건에 맞지 않는 핀도 보인다
  await press("목록에서");
  expect(days()).toEqual(["1일차", "2일차", "3일차"]);
  expect(scrolled).toEqual(["일정 42"]);
  await press("둘째 날만");
  await press("핀 1");
  await press("목록에서");
  expect(days()).toEqual(["2일차"]);
});

test("골라 보는 동안 후보지 칸에도 무엇만 보는지 알린다", async () => {
  open();
  const places = screen.getByRole("region", { name: "후보지" });
  expect(places).not.toHaveTextContent("보고 있어요");
  await press("둘째 날만");
  expect(places).toHaveTextContent("‘2일차’만 보고 있어요.");
  await press("음식점만");
  expect(places).toHaveTextContent("‘2일차’, ‘음식점’만 보고 있어요.");
  await press("모두");
  expect(places).not.toHaveTextContent("보고 있어요");
});

test("고른 날이 없어지면 모두 보여 준다", async () => {
  const { rerender } = open();
  await press("둘째 날만");
  rerender(<OpenRoom state={{ ...state, room: { ...state.room, endDate: "2027-02-06" } }} justCreated={false} onReload={vi.fn()} />);
  expect(days()).toEqual(["1일차"]);
  expect(plan()).not.toHaveTextContent("보고 있어요");
});

test("직접 핀을 찍으러 가면 지도 칸으로 바꾸고 조건을 푼다. 그만두면 그 버튼으로 돌아온다", async () => {
  open();
  await press("둘째 날만");
  await press("직접 핀 찍기");
  expect(within(screen.getByRole("group", { name: "보기 고르기" })).getByRole("button", { pressed: true })).toHaveTextContent("지도");
  expect(candidates()).toHaveLength(3);
  await press("그만");
  expect(screen.getByRole("button", { name: "직접 핀 찍기", pressed: false })).toHaveFocus();
});

test("찍은 곳을 넣으면 알리고, 그사이 고른 조건을 푼다", async () => {
  open();
  await press("직접 핀 찍기");
  await press("음식점만");
  await press("넣음");
  expect(screen.getByText("빵집 · 후보지에 넣었어요")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "넣음" })).not.toBeInTheDocument();
  expect(candidates()).toHaveLength(3);
});

test("찍는 동안 보기만 하게 되면 찍기를 멈춘다", async () => {
  const { rerender } = open();
  await press("직접 핀 찍기");
  const members = [{ ...state.members[0], role: "VIEWER" }] as RoomState["members"];
  rerender(<OpenRoom state={{ ...state, members }} justCreated={false} onReload={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "그만" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "직접 핀 찍기" })).not.toBeInTheDocument();
});
