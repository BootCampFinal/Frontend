import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

vi.mock("@/widgets/room-map", () => ({ RoomMap: () => null }));

const onReload = vi.fn();
beforeEach(() => {
  server.mockReset();
  onReload.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", server);
});
afterEach(() => void vi.useRealTimers());

const place = (id: number, name: string, folderId: number) => ({
  id, name, folderId, tagId: 21, address: null, latitude: 33, longitude: 126, description: null, source: "TOUR_API",
  publicPlaceId: id, createdByNickname: "영희",
});
const item = (id: number, placeId: number, dayNumber: number, position: number) => ({
  id, placeId, dayNumber, position, startTime: null, memo: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [{ id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" }],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [
    { id: 11, name: "기본 폴더", isDefault: true },
    { id: 12, name: "먹을 곳", isDefault: false },
  ],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }],
  places: [place(1, "태종대", 11), place(2, "감천마을", 11), place(3, "해운대", 11)],
  planItems: [item(41, 1, 1, 0), item(42, 2, 1, 1), item(43, 1, 2, 0)],
} as unknown as RoomState;
const without = (id: number, version: number) => ({
  version, places: state.places.filter((each) => each.id !== id), planItems: state.planItems.filter(({ placeId }) => placeId !== id),
});

const room = (changed: Partial<RoomState> = {}) => <OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={onReload} />;
const panel = (name: string) => within(screen.getByRole("region", { name }));
const toast = () => screen.getAllByRole("status").at(-1)!;
const undoButtons = () => screen.queryAllByRole("button", { name: "되돌리기" });
const names = (day: string) => panel(day).queryAllByRole("listitem").map((card) => card.querySelector("p")!.textContent);
// 시간을 멈춰 두는 테스트에서도 쓰려고 userEvent를 쓰지 않는다
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
/** 지우고 서버의 답까지 받는다. */
async function remove(region: string, name: string, undoId: number, version = 2) {
  accept({ undoId, version });
  fireEvent.click(panel(region).getByRole("button", { name: `${name} 메뉴` }));
  await act(async () => press(region === "후보지" ? /^지우기/ : "일정에서 빼기"));
}
const wait = (time: number) => act(async () => vi.advanceTimersByTime(time));

test("t48 지운 후보지를 되돌리면 있던 폴더, 날짜, 순서로 돌아온다", async () => {
  const view = render(room());
  await remove("후보지", "태종대", 5);
  expect(toast()).toHaveTextContent("태종대를 지웠어요");
  view.rerender(room(without(1, 2)));
  expect(names("1일차")).toEqual(["감천마을"]);

  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  onReload.mockReset();
  press("되돌리기");
  expect(undoButtons()).toHaveLength(0); // 누르는 즉시 치워 요청이 한 번만 간다
  expect(screen.getByRole("banner")).toHaveTextContent("저장하는 중");
  await act(async () => resolve(Response.json({ success: true, data: { version: 3 }, error: null })));
  expect(calls()).toEqual(["DELETE /api/rooms/7/places/1", "POST /api/rooms/7/undos/5"]);
  expect(onReload).toHaveBeenCalledOnce();
  expect(panel("후보지").queryByText("태종대")).not.toBeInTheDocument(); // 응답만 보고 되살리지 않는다
  view.rerender(room({ version: 3 }));
  expect(panel("후보지").getByText("태종대")).toBeInTheDocument();
  expect(names("1일차")).toEqual(["태종대", "감천마을"]);
  expect(names("2일차")).toEqual(["태종대"]);
  expect(toast()).toBeEmptyDOMElement();
  expect(screen.getByRole("banner")).not.toHaveTextContent("저장하는 중");
});

test("t64 t65 되돌릴 수 없으면 서버가 준 까닭을 알리고, 다시 하기는 붙지 않는다", async () => {
  render(room());
  await remove("일정", "감천마을", 6);
  expect(toast()).toHaveTextContent("감천마을을 1일차에서 뺐어요");
  refuse(409, "CONFLICT"); // 이때 message는 「서버 문구」다
  press("되돌리기");
  await waitFor(() => expect(toast()).toHaveTextContent("서버 문구"));
  expect(within(toast()).queryByRole("button")).not.toBeInTheDocument();
  expect(calls().at(-1)).toBe("POST /api/rooms/7/undos/6");
});

test("서버에 닿지 못하면 알리고, 다시 하기로 되돌릴 수 있다", async () => {
  render(room());
  await remove("후보지", "태종대", 5);
  server.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  press("되돌리기");
  await waitFor(() => expect(toast()).toHaveTextContent("되돌리지 못했어요"));
  expect(undoButtons()).toHaveLength(0);
  accept({ version: 3 });
  await act(async () => press("다시 하기"));
  expect(calls().filter((call) => call === "POST /api/rooms/7/undos/5")).toHaveLength(2);
  expect(toast()).toBeEmptyDOMElement();
});

test("여러 개를 지우면 따로 보이고 저마다 5초를 센다", async () => {
  vi.useFakeTimers();
  render(room());
  await remove("후보지", "태종대", 5);
  await wait(2_000);
  accept({ undoId: 6, version: 3 });
  press("먹을 곳"); // 고르고, 한 번 더 눌러 이름 바꾸기 창을 연다
  press("먹을 곳");
  await act(async () => press("폴더 지우기"));
  await wait(2_000);
  await remove("일정", "감천마을", 7, 4);
  const texts = () => undoButtons().map((button) => button.parentElement!.querySelector("p")!.textContent);
  expect(texts()).toEqual(["태종대를 지웠어요", "‘먹을 곳’ 폴더를 지웠어요", "감천마을을 1일차에서 뺐어요"]);
  await wait(999);
  expect(texts()).toHaveLength(3);
  await wait(1);
  expect(texts()).toEqual(["‘먹을 곳’ 폴더를 지웠어요", "감천마을을 1일차에서 뺐어요"]);
  accept({ version: 5 });
  await act(async () => fireEvent.click(undoButtons()[0]));
  expect(calls().at(-1)).toBe("POST /api/rooms/7/undos/6");
  expect(texts()).toEqual(["감천마을을 1일차에서 뺐어요"]);
  await wait(4_000);
  expect(undoButtons()).toHaveLength(0);
});

test("다른 사람이 지웠거나 먼저 지운 것에는 되돌리기가 보이지 않는다", async () => {
  const view = render(room());
  view.rerender(room(without(1, 2)));
  expect(panel("후보지").queryByText("태종대")).not.toBeInTheDocument();
  expect(toast()).toBeEmptyDOMElement();
  refuse(404, "NOT_FOUND");
  fireEvent.click(panel("후보지").getByRole("button", { name: "해운대 메뉴" }));
  await act(async () => press(/^지우기/));
  expect(toast()).toHaveTextContent("해운대를 지웠어요");
  expect(undoButtons()).toHaveLength(0);
});

test("잇따라 되돌리지 못하면 저마다 다시 할 수 있다", async () => {
  render(room());
  await remove("후보지", "태종대", 5);
  await remove("후보지", "해운대", 6, 3);
  server.mockRejectedValue(new TypeError("Failed to fetch"));
  await act(async () => fireEvent.click(undoButtons()[0]));
  await act(async () => fireEvent.click(undoButtons()[0]));
  expect(screen.getAllByRole("button", { name: "다시 하기" })).toHaveLength(2);
});

test("키보드로는 Tab 한 번에 되돌리기로 가고, 다시 누르거나 사라지면 있던 자리로 온다", async () => {
  render(room());
  await remove("후보지", "태종대", 5);
  const beside = panel("후보지").getByRole("button", { name: "감천마을 메뉴" });
  expect(beside).toHaveFocus();
  await userEvent.tab();
  expect(undoButtons()[0]).toHaveFocus();
  await userEvent.tab();
  expect(beside).toHaveFocus();
  await userEvent.tab(); // 한 번 다녀왔으면 원래 순서대로 간다
  expect(undoButtons()[0]).not.toHaveFocus();

  await remove("후보지", "감천마을", 6, 3);
  await userEvent.tab();
  expect(undoButtons()[1]).toHaveFocus();
  accept({ version: 4 });
  await userEvent.keyboard("{Enter}");
  expect(calls().at(-1)).toBe("POST /api/rooms/7/undos/6");
  expect(panel("후보지").getByRole("button", { name: "해운대 메뉴" })).toHaveFocus();
});

test("빨리 두 번 눌러도 그 자리로 내려온 다른 것까지 되돌리지 않는다", async () => {
  render(room());
  await remove("후보지", "태종대", 5);
  await remove("후보지", "해운대", 6, 3);
  accept({ version: 4 });
  await act(async () => fireEvent.click(undoButtons()[1], { detail: 1 }));
  await act(async () => fireEvent.click(undoButtons()[0], { detail: 2 }));
  expect(calls().filter((call) => call.startsWith("POST"))).toEqual(["POST /api/rooms/7/undos/6"]);
  expect(undoButtons()).toHaveLength(1);
});
