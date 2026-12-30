import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ onFilter }: { onFilter: (filter: object) => void }) => (
    <button onClick={() => onFilter({ day: "all", tagId: 21 })}>명소만 보기</button>
  ),
}));

/** 테스트 화면에는 자리가 없어서 정해 준다. 일정은 x가 300에서 700, 한 줄은 100이고 날 이름도 한 줄이다. */
const ROW = 100;
const BAR = 5000; // 아래의 날짜 미정 칸
beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const rows = [...document.querySelectorAll("[data-plan-column] :is(h3, li:not([hidden]), section > p)")];
    const mine = rows.filter((row) => row === this || (this.matches("section") && this.contains(row))).map((row) => rows.indexOf(row));
    if (this.matches("[role=group][aria-label=폴더]")) return new DOMRect(0, -200, 290, 100);
    const chip = [...document.querySelectorAll("[role=group][aria-label=폴더] > button")].indexOf(this);
    if (chip >= 0) return new DOMRect(chip * 100, -200, 90, 100);
    if (this.matches("[data-plan-column]")) return new DOMRect(300, 0, 400, BAR + ROW);
    if (this.matches(".absolute.bottom-0")) return new DOMRect(300, BAR, 400, ROW);
    return mine.length > 0 ? new DOMRect(300, mine[0] * ROW, 400, mine.length * ROW) : new DOMRect();
  };
});

const place = (id: number, name: string) => ({
  id, name, tagId: 21, folderId: 11, address: null, latitude: 33, longitude: 126, description: null, source: "MANUAL",
  publicPlaceId: null, createdByNickname: "영희",
});
const item = (id: number, placeId: number, dayNumber: number | null, position: number) => ({
  id, placeId, dayNumber, position, startTime: null, memo: null, createdByNickname: "영희",
});
const base = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [{ id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" }],
  room: { id: 7, name: "제주", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본 폴더", isDefault: true }], tags: [],
  places: [place(1, "일출봉"), place(2, "식당"), place(3, "쇠소깍")],
  planItems: [item(41, 1, 1, 0), item(42, 2, 1, 1), item(43, 1, 2, 0)],
} as unknown as RoomState;
// 줄: 0 1일차, 1 일출봉, 2 식당, 3 2일차, 4 일출봉, 5 3일차, 6 빈 칸

const onReload = vi.fn();
const view = (changed: object = {}) => <OpenRoom state={{ ...base, ...changed }} justCreated={false} onReload={onReload} />;
const row = (number: number) => number * ROW + 10; // 그 줄의 위쪽
const candidate = (id: number) => document.querySelector(`[data-place="${id}"]`)!;
const planned = (id: number) => document.querySelector(`[data-item="${id}"]`)!;
const names = (day: string) =>
  within(screen.getByRole("region", { name: day })).queryAllByRole("listitem").map((card) => card.textContent);

/** 들고 그 자리까지 간다. 놓지는 않는다. */
function carry(card: Element, y: number, x = 400) {
  fireEvent.mouseDown(card, { clientX: 10, clientY: 10, button: 0 });
  fireEvent.mouseMove(document, { clientX: 30, clientY: 10 });
  fireEvent.mouseMove(document, { clientX: x, clientY: y });
}
const release = () => fireEvent.mouseUp(document);

test("후보지를 끌면 놓을 자리와 번호가 보이고, 놓은 자리에 담긴다", async () => {
  const { rerender } = render(view());
  carry(candidate(3), row(2));
  expect(names("1일차")).toEqual(["1일출봉", "여기에 놓으면 2번이 돼요", "3식당"]);
  expect(calls()).toEqual([]);
  accept({ id: 44, version: 2 });
  release();
  expect(names("1일차")).toEqual(["1일출봉", "2쇠소깍", "3식당"]); // 저장을 기다리지 않는다
  await waitFor(() => expect(onReload).toHaveBeenCalled());
  expect(calls()).toEqual(["POST /api/rooms/7/plan-items"]);
  expect(sentBody()).toEqual({ placeId: 3, dayNumber: 1, beforeItemId: 42 });
  rerender(view({ version: 2, planItems: [...base.planItems.slice(0, 1), item(44, 3, 1, 1), item(42, 2, 1, 2)] }));
  expect(names("1일차")).toEqual(["1일출봉", "2쇠소깍", "3식당"]); // 두 번 보이지 않는다
});

test("담지 못하면 빠지고, 다시 하기를 누르면 같은 자리에 담는다", async () => {
  render(view());
  carry(candidate(3), row(1));
  refuse(500, "INTERNAL_ERROR");
  release();
  expect(await screen.findByText("날짜에 담지 못했어요")).toBeInTheDocument();
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
  accept({ id: 44, version: 2 });
  await new Promise((done) => setTimeout(done, 50)); // dnd-kit은 놓은 뒤 50ms 동안 클릭을 막는다
  fireEvent.click(screen.getByRole("button", { name: "다시 하기" }));
  expect(names("1일차")).toEqual(["1쇠소깍", "2일출봉", "3식당"]);
  await waitFor(() => expect(sentBody()).toEqual({ placeId: 3, dayNumber: 1, beforeItemId: 41 }));
});

test("태그로 골라 볼 때 제자리에 놓으면 숨은 카드와의 순서도 그대로다", () => {
  const tags = [{ id: 21, name: "명소", code: "SIGHT" }, { id: 22, name: "음식점", code: "FOOD" }];
  const places = [place(1, "일출봉"), { ...place(2, "식당"), tagId: 22 }, place(3, "쇠소깍")];
  render(view({ tags, places, planItems: [item(41, 1, 1, 0), item(42, 2, 1, 1), item(43, 3, 1, 2)] }));
  fireEvent.click(screen.getByRole("button", { name: "명소만 보기" }));
  expect(names("1일차")).toEqual(["1일출봉명소", "3쇠소깍명소"]);
  carry(planned(41), row(1));
  expect(names("1일차")).toEqual(["여기에 놓으면 1번이 돼요", "3쇠소깍명소"]);
  release();
  expect(names("1일차")).toEqual(["1일출봉명소", "3쇠소깍명소"]);
  expect(calls()).toEqual([]);
});

test("비어 있는 날과 끄는 동안만 보이는 날짜 미정 칸에도 놓을 수 있다", async () => {
  render(view());
  expect(screen.queryByText("언제 갈지 못 정한 곳은 여기에")).not.toBeInTheDocument();
  carry(candidate(3), row(6));
  expect(screen.getByText("언제 갈지 못 정한 곳은 여기에")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "3일차" })).toHaveTextContent("여기에 놓으면 1번이 돼요");
  fireEvent.mouseMove(document, { clientX: 400, clientY: BAR + 10 });
  expect(screen.getByText("여기에 놓으면 날짜 미정에 담겨요")).toBeInTheDocument();
  accept({ id: 44, version: 2 });
  release();
  expect(names("날짜 미정")).toEqual(["1쇠소깍"]);
  await waitFor(() => expect(sentBody()).toEqual({ placeId: 3, dayNumber: null, beforeItemId: null }));
  expect(screen.queryByText("언제 갈지 못 정한 곳은 여기에")).not.toBeInTheDocument();
});

test("같은 날에서 끌면 든 카드 대신 놓을 자리가 보인다", async () => {
  render(view());
  carry(planned(42), row(1));
  expect(names("1일차")).toEqual(["여기에 놓으면 1번이 돼요", "2일출봉"]);
  accept({ id: 42, version: 2, skippedFields: [] });
  release();
  expect(names("1일차")).toEqual(["1식당", "2일출봉"]);
  await waitFor(() => expect(calls()).toEqual(["PUT /api/rooms/7/plan-items/42/position"]));
  expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: 41 });
});

test("다른 날로 끌면 원래 자리도 보이고, 저장하지 못하면 돌아온다", async () => {
  render(view());
  carry(planned(41), row(4));
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
  expect(names("2일차")).toEqual(["여기에 놓으면 1번이 돼요", "2일출봉"]);
  refuse(500, "INTERNAL_ERROR");
  release();
  expect(names("2일차")).toEqual(["1일출봉", "2일출봉"]);
  expect(await screen.findByText("저장하지 못해서 순서를 제자리로 돌렸어요")).toBeInTheDocument();
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
});

test("10곳이 넘는 날에서도 가운데로 옮긴다", async () => {
  render(view({ planItems: Array.from({ length: 12 }, (_, index) => item(101 + index, 1, 1, index)) }));
  carry(planned(112), row(6));
  expect(names("1일차")[5]).toBe("여기에 놓으면 6번이 돼요");
  accept({ id: 112, version: 2, skippedFields: [] });
  release();
  await waitFor(() => expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: 106 }));
});

test.each([
  ["일정 밖에 놓기", () => (carry(planned(42), row(1), 900), release())],
  ["제자리에 놓기", () => (carry(planned(42), row(2)), release())],
  ["Esc로 그만두기", () => (carry(planned(42), row(1)), fireEvent.keyDown(document, { code: "Escape" }), release())],
  ["누르기만 하기", () => (fireEvent.mouseDown(planned(42), { clientX: 10, clientY: 10, button: 0 }), release())],
])("저장하지 않는다: %s", (_, act) => {
  render(view());
  act();
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
  expect(calls()).toEqual([]);
});

test("메뉴 버튼을 잡고는 끌리지 않는다", () => {
  render(view());
  carry(within(candidate(3) as HTMLElement).getByRole("button", { name: "쇠소깍 메뉴" }), row(1));
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
});

test("보기만 하는 사람은 끌 수 없다", () => {
  render(view({ members: [{ id: 1, nickname: "영희", role: "VIEWER", status: "ACTIVE" }] }));
  carry(planned(42), row(1));
  release();
  carry(candidate(3), row(1));
  release();
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
  expect(calls()).toEqual([]);
});

const withFolders = {
  folders: [{ id: 11, name: "기본", isDefault: true }, { id: 12, name: "바다", isDefault: false }, { id: 13, name: "먹을 곳", isDefault: false }],
  places: [place(1, "일출봉"), place(2, "식당"), { ...place(3, "쇠소깍"), folderId: 12 }],
};
const folders = () => within(screen.getByRole("group", { name: "폴더" })).getAllByRole("button").map((button) => button.textContent);
const candidates = () => within(screen.getByRole("region", { name: "후보지" })).queryAllByRole("listitem").map((card) => card.textContent);
/** 폴더 줄에서 몇 번째 버튼 위로 가는지 */
const carryToFolder = (card: Element, index: number) => carry(card, -150, index * 100 + 50);

test("후보지를 폴더에 놓으면 폴더만 바꾸고, 일차 배지는 그대로다", async () => {
  render(view(withFolders));
  carryToFolder(candidate(1), 1);
  expect(candidate(1)).toHaveTextContent("1일차, 2일차");
  accept({ id: 1, version: 2, skippedFields: [] });
  release();
  await waitFor(() => expect(onReload).toHaveBeenCalled());
  expect(calls()).toEqual(["PATCH /api/rooms/7/places/1"]);
  expect(sentBody()).toEqual({ folderId: 12 });
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
  expect(await screen.findByText("일출봉을 ‘바다’ 폴더로 옮겼어요")).toBeInTheDocument();
  await new Promise((done) => setTimeout(done, 50)); // dnd-kit은 놓은 뒤 50ms 동안 클릭을 막는다
  fireEvent.click(screen.getByRole("button", { name: "바다" }));
  expect(candidates()).toEqual(["일출봉1일차, 2일차", "쇠소깍"]);
});

test("폴더를 보다가 끌면 전체가 기본 폴더로 바뀌고, 거기 놓으면 폴더에서 빠진다", async () => {
  render(view(withFolders));
  fireEvent.click(screen.getByRole("button", { name: "바다" }));
  expect(folders()).toEqual(["전체", "바다", "먹을 곳", ""]);
  carryToFolder(candidate(3), 0);
  expect(folders()).toEqual(["기본 폴더", "바다", "먹을 곳"]);
  accept({ id: 3, version: 2, skippedFields: [] });
  release();
  expect(candidates()).toEqual([]);
  expect(await screen.findByText("쇠소깍을 기본 폴더로 옮겼어요")).toBeInTheDocument();
  expect(sentBody()).toEqual({ folderId: 11 });
  expect(folders()).toEqual(["전체", "바다", "먹을 곳", ""]);
});

test.each([
  ["같은 폴더", () => carryToFolder(candidate(3), 1)],
  ["전체", () => carryToFolder(candidate(3), 0)],
  ["담은 항목을 폴더에", () => carryToFolder(planned(42), 1)],
])("폴더 줄에 놓아도 저장하지 않는다: %s", (_, act) => {
  render(view(withFolders));
  act();
  release();
  expect(calls()).toEqual([]);
  expect(names("1일차")).toEqual(["1일출봉", "2식당"]);
});

test("보기만 하는 사람은 폴더로도 끌 수 없다", () => {
  render(view({ ...withFolders, members: [{ id: 1, nickname: "영희", role: "VIEWER", status: "ACTIVE" }] }));
  carryToFolder(candidate(1), 1);
  release();
  expect(calls()).toEqual([]);
});
