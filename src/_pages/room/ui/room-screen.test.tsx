import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { accept, answer, calls, refuse, server } from "@/shared/lib/fake-server";
import { FakeSocket, socket } from "@/shared/lib/fake-socket";
import { RoomScreen } from "./room-screen";

const scrollIntoView = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 5), toFake: ["Date"] });
  server.mockReset();
  scrollIntoView.mockReset();
  vi.stubGlobal("fetch", server);
  vi.stubGlobal("WebSocket", FakeSocket);
  Element.prototype.scrollIntoView = scrollIntoView; // jsdom에는 없다
});
afterEach(() => {
  vi.useRealTimers();
});

const trip = { startDate: "2027-02-06", endDate: "2027-02-08" };
const members = [
  { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
  { id: 2, nickname: "철수", role: "EDITOR", status: "ACTIVE" },
  { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
];
const item = (id: number, dayNumber: number | null) => ({
  id, dayNumber, placeId: 31, position: 0, startTime: null, memo: null, createdByNickname: "영희",
});

const state = ({ period = trip, ...changed }: Record<string, unknown> & { period?: object } = {}) => ({
  changed: true, version: 1, onlineMemberIds: [], myMemberId: 1, members, editRequests: [], folders: [], tags: [],
  places: [], planItems: [],
  room: { id: 7, name: "부산 2박", description: null, country: "KR", linkRole: "VIEWER", ...period },
  ...changed,
});

function open(changed?: Parameters<typeof state>[0]) {
  accept(state(changed));
  render(<RoomScreen roomId={7} />);
  return screen.findByRole("heading", { level: 1 });
}
const chosenDay = () =>
  within(screen.getByRole("region", { name: "일정" })).getByRole("button", { pressed: true }).textContent;
const undecided = () => screen.queryByRole("region", { name: "날짜 미정" });

test("회의실을 열면 이름과 기간, 날짜 칸이 보인다", async () => {
  const name = await open();
  expect(name).toHaveTextContent("부산 2박");
  expect(calls()).toEqual(["GET /api/rooms/7/state"]);
  expect(screen.getByText("2월 6일 토 – 8일 월 · 2박 3일")).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /일차/ }).map((day) => day.textContent)).toEqual([
    "1일차 2월 6일 토",
    "2일차 2월 7일 일",
    "3일차 2월 8일 월",
  ]);
  expect(undecided()).not.toBeInTheDocument();
});

test("t07 기간을 정하지 않은 회의실은 날짜 미정 칸만 보인다", async () => {
  await open({ period: { startDate: null, endDate: null } });
  expect(undecided()).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /일차/ })).not.toBeInTheDocument();
});

test("기간을 정했어도 날짜 미정에 담은 곳이 있으면 그 칸이 보인다", async () => {
  await open({ planItems: [item(1, null), item(2, 2), item(3, 2)] });
  expect(undecided()).toHaveTextContent("1곳 남았어요");
  expect(within(screen.getByRole("region", { name: "2일차" })).getAllByRole("listitem")).toHaveLength(2);
});

test("여행 전에는 첫째 날이 골라져 있고, 다른 날을 고를 수 있다", async () => {
  await open();
  expect(chosenDay()).toContain("1일차");
  expect(scrollIntoView).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: /3일차/ }));
  expect(chosenDay()).toContain("3일차");
});

test.each([
  [new Date(2027, 1, 7, 0, 5), "2일차"],
  [new Date(2027, 1, 8, 23, 55), "3일차"],
])("여행 중이면 오늘이 골라져 있고 그 날부터 보인다: %s", async (now, expected) => {
  vi.setSystemTime(now);
  await open();
  expect(chosenDay()).toContain(expected);
  expect(scrollIntoView).toHaveBeenCalledOnce();
});

test("여행이 끝났으면 첫째 날이 골라져 있다", async () => {
  vi.setSystemTime(new Date(2027, 1, 9));
  await open();
  expect(chosenDay()).toContain("1일차");
});

test.each([
  [1, false],
  [2, false],
  [3, true],
  [99, true],
])("보기만 하는 사람에게만 알린다: 일행 %i", async (myMemberId, shown) => {
  await open({ myMemberId });
  expect(screen.getByRole("banner").textContent?.includes("보기만 할 수 있어요")).toBe(shown);
});

const basic = { id: 11, name: "기본 폴더", isDefault: true };
const place = {
  id: 31, folderId: 11, tagId: 21, name: "협재해수욕장", address: null, latitude: 33.4, longitude: 126.2,
  description: null, source: "TOUR_API", publicPlaceId: 9001, createdByNickname: "영희",
};

test("장소를 찾아 담고 돌아오면 후보지에 나타난다", async () => {
  await open({ folders: [basic] });
  const found = { publicPlaceId: 9001, name: "협재해수욕장", address: null, latitude: 33.4, longitude: 126.2, alreadyAdded: false };
  answer({
    [`GET /api/rooms/7/place-search?q=${encodeURIComponent("협재")}&page=1`]: { items: [found], hasNext: false },
    "POST /api/rooms/7/places": { id: 31, version: 2 },
    "GET /api/rooms/7/state?since=1": state({ folders: [basic], tags: [{ id: 21, name: "명소", code: "SIGHT" }], places: [place] }),
  });
  await userEvent.click(screen.getByRole("button", { name: "장소 검색" }));
  const panel = screen.getByRole("region", { name: "장소 찾기" });
  await userEvent.type(within(panel).getByRole("textbox", { name: "장소 이름" }), "협재");
  await userEvent.click(await within(panel).findByRole("button", { name: "협재해수욕장 담기" }));
  await within(panel).findByRole("button", { name: "협재해수욕장 담은 곳" });
  await userEvent.click(within(panel).getByRole("button", { name: "후보지로 돌아가기" }));
  expect(await within(screen.getByRole("region", { name: "후보지" })).findByRole("listitem")).toHaveTextContent("협재해수욕장명소");
  expect(screen.getByRole("button", { name: "장소 검색" })).toHaveFocus();
});

test("날짜에 담으면 배지와 일정 카드, 알림이 보인다", async () => {
  await open({ folders: [basic], places: [place] });
  answer({
    "POST /api/rooms/7/plan-items": { id: 41, version: 2 },
    "GET /api/rooms/7/state?since=1": state({ version: 2, folders: [basic], places: [place], planItems: [item(41, 2)] }),
  });
  await userEvent.click(screen.getByRole("button", { name: "협재해수욕장 메뉴" }));
  await userEvent.click(screen.getByRole("button", { name: "날짜에 담기" }));
  await userEvent.click(screen.getByRole("radio", { name: /2일차/ }));
  await userEvent.click(screen.getByRole("button", { name: "2일차에 담기" }));
  expect(await within(screen.getByRole("region", { name: "2일차" })).findByRole("listitem")).toHaveTextContent("협재해수욕장");
  expect(within(screen.getByRole("region", { name: "후보지" })).getByRole("listitem")).toHaveTextContent("협재해수욕장2일차");
  expect(screen.getByRole("status")).toHaveTextContent("협재해수욕장 · 2일차에 담았어요");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("보기만 하는 사람에게는 장소 검색과 폴더 만들기, 카드 메뉴가 보이지 않는다", async () => {
  await open({ myMemberId: 3, folders: [basic], places: [place], planItems: [item(41, 1), item(42, 1)] });
  expect(screen.getAllByText("협재해수욕장")).toHaveLength(3);
  expect(screen.queryByRole("button", { name: /메뉴/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "장소 검색" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "새 폴더 만들기" })).not.toBeInTheDocument();
});

const invite = { code: "Xk3v9Qp2", expired: false, linkRole: "VIEWER" };

test("초대하기를 누르면 초대 창이 열리고, 그사이 들어온 일행도 보인다", async () => {
  await open({ members: members.slice(0, 1) });
  answer({ "GET /api/rooms/7/invite": invite, "GET /api/rooms/7/state?since=1": state({ members }) });
  await userEvent.click(screen.getByRole("button", { name: "초대하기" }));
  const dialog = await screen.findByRole("dialog", { name: "초대하기" });
  expect(await within(dialog).findByText("일행 3명")).toBeInTheDocument();
  expect(within(dialog).getByRole("textbox", { name: "초대 링크" })).toHaveDisplayValue(/\/i\/Xk3v9Qp2$/);
  await userEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("회의실 상태를 다시 받지 못해도 보던 화면은 그대로다", async () => {
  await open();
  answer({ "GET /api/rooms/7/invite": invite });
  await userEvent.click(screen.getByRole("button", { name: "초대하기" }));
  await waitFor(() => expect(calls().filter((call) => call.startsWith("GET /api/rooms/7/state"))).toHaveLength(2));
  expect(await screen.findByText("일행 3명")).toBeInTheDocument();
});

test("막 만든 회의실에서는 초대 링크부터 보여 주고, 닫으면 주소에서 표시를 지운다", async () => {
  window.history.replaceState(null, "", "/rooms/7?created=1");
  answer({ "GET /api/rooms/7/state": state(), "GET /api/rooms/7/invite": invite });
  render(<RoomScreen roomId={7} justCreated />);
  const dialog = await screen.findByRole("dialog", { name: "회의실을 만들었어요" });
  expect(await within(dialog).findByRole("textbox", { name: "초대 링크" })).toHaveDisplayValue(/\/i\/Xk3v9Qp2$/);
  await userEvent.click(within(dialog).getByRole("button", { name: "먼저 혼자 둘러보기" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(window.location.pathname + window.location.search).toBe("/rooms/7");
});

test.each([
  [404, "NOT_FOUND"],
  [400, "INVALID_INPUT"],
])("없거나 일행이 아닌 회의실이면 안내 화면이 나온다: %i", async (status, code) => {
  refuse(status, code);
  render(<RoomScreen roomId={7} />);
  expect(screen.getByRole("status")).toHaveTextContent("불러오는 중");
  expect(await screen.findByRole("alert")).toHaveTextContent("들어갈 수 없는 회의실입니다");
  expect(screen.getByRole("link", { name: "내 회의실로 가기" })).toHaveAttribute("href", "/rooms");
});

test("불러오지 못하면 다시 불러올 수 있다", async () => {
  refuse(500, "INTERNAL_ERROR");
  render(<RoomScreen roomId={7} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("회의실을 불러오지 못했어요");
  refuse(404, "NOT_FOUND");
  await userEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
  expect(await screen.findByText(/들어갈 수 없는 회의실입니다/)).toBeInTheDocument();
});

test("다른 사람이 바꾸거나 들어오면 새로 고치지 않아도 보이고, 고른 날은 그대로다", async () => {
  await open({ onlineMemberIds: [1] });
  await userEvent.click(screen.getByRole("button", { name: /3일차/ }));
  accept(state({ version: 2, onlineMemberIds: [1, 2], planItems: [item(1, 2)] }));
  act(() => socket().send(2, [1, 2]));
  expect(await within(screen.getByRole("region", { name: "2일차" })).findByRole("listitem")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "지금 보는 사람" })).toHaveTextContent("2명 보는 중");
  expect(chosenDay()).toContain("3일차");
});

test.each([2, 3])("방장이 아니면 만든 직후의 주소로 열어도 「회의실을 만들었어요」가 뜨지 않는다: 일행 %i", async (myMemberId) => {
  accept(state({ myMemberId }));
  render(<RoomScreen roomId={7} justCreated />);
  await screen.findByRole("heading", { level: 1 });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(calls()).toEqual(["GET /api/rooms/7/state"]);
});
