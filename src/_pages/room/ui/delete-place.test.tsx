import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomMap } from "@/widgets/room-map";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import { useDropPlace } from "../model/use-drop-place";
import { OpenRoom } from "./open-room";

/** 지도 대신 핀 이름만 적는다. 지도는 room-map의 테스트에서 본다. */
vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ places, planItems }: ComponentProps<typeof RoomMap>) => (
    <p>{`핀: ${places.map(({ name }) => name).join(", ")} / 일정 ${planItems.length}`}</p>
  ),
}));

const onReload = vi.fn();
beforeEach(() => {
  server.mockReset();
  onReload.mockReset();
  vi.stubGlobal("fetch", server);
});

const place = (id: number, name: string) => ({
  id, name, tagId: 21, folderId: 11, address: null, latitude: 33, longitude: 126, description: null, source: "MANUAL",
  publicPlaceId: null, createdByNickname: "영희",
});
const item = (id: number, placeId: number, dayNumber: number, position: number) => ({
  id, placeId, dayNumber, position, startTime: null, memo: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [
    { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
    { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
  ],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본 폴더", isDefault: true }],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }],
  places: [place(1, "태종대"), place(2, "감천마을"), place(3, "해운대")],
  planItems: [item(41, 1, 1, 0), item(42, 2, 1, 1), item(43, 1, 2, 0)],
} as unknown as RoomState;

const room = (changed: Partial<RoomState> = {}) => <OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={onReload} />;
const plan = () => screen.getByRole("region", { name: "일정" });
const folder = () => screen.getByRole("region", { name: "후보지" });
const toast = () => screen.getAllByRole("status").at(-1);
const openMenu = (name: string) => userEvent.click(within(folder()).getByRole("button", { name: `${name} 메뉴` }));
const menuItem = () => screen.getByRole("button", { name: /^지우기/ });
const failure = (status = 500, code = "INTERNAL_ERROR") =>
  Response.json({ success: false, data: null, error: { code, message: "", fieldErrors: [] } }, { status });
async function remove(name: string) {
  await openMenu(name);
  await userEvent.click(menuItem());
}

test("t34 두 날짜에 담긴 곳을 지우면 묻지 않고 폴더, 두 날짜, 지도에서 모두 사라진다", async () => {
  const view = render(room());
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await remove("태종대");
  const gone = () => {
    expect(within(folder()).queryByText("태종대")).not.toBeInTheDocument();
    expect(within(plan()).queryByText("태종대")).not.toBeInTheDocument();
    expect(screen.getByText("핀: 감천마을, 해운대 / 일정 1")).toBeInTheDocument();
  };
  gone(); // 저장을 기다리지 않는다
  expect(screen.getByRole("banner")).toHaveTextContent("저장하는 중");
  resolve(Response.json({ success: true, data: { undoId: 5, version: 3 }, error: null }));
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 지웠어요"));
  expect(calls()).toEqual(["DELETE /api/rooms/7/places/1"]);
  expect(onReload).toHaveBeenCalledOnce();
  view.rerender(room({ version: 2 })); // 지우기 전 상태가 늦게 와도 다시 나타나지 않는다
  gone();
  view.rerender(room({ version: 3, places: state.places.slice(1), planItems: state.planItems.slice(1, 2) }));
  gone();
  expect(screen.getByRole("banner")).not.toHaveTextContent("저장하는 중");
});

test("지우지 못하면 다시 나타나고, 다시 하기로 지울 수 있다", async () => {
  render(room());
  refuse(500, "INTERNAL_ERROR");
  await remove("태종대");
  await waitFor(() => expect(toast()).toHaveTextContent("후보지를 지우지 못했어요"));
  expect(within(folder()).getByText("태종대")).toBeInTheDocument();
  expect(within(plan()).getAllByText("태종대")).toHaveLength(2);
  accept({ undoId: 5, version: 2 });
  await userEvent.click(screen.getByRole("button", { name: "다시 하기" }));
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 지웠어요"));
  expect(within(folder()).queryByText("태종대")).not.toBeInTheDocument();
});

test("그사이 다른 사람이 먼저 지웠으면 지운 것으로 본다", async () => {
  render(room());
  refuse(404, "NOT_FOUND");
  await remove("태종대");
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 지웠어요"));
  expect(within(folder()).queryByText("태종대")).not.toBeInTheDocument();
});

test("잇따라 지워도 하나만 실패하면 그것만 다시 나타난다", async () => {
  render(room());
  const first = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(first.promise);
  await remove("태종대");
  accept({ undoId: 5, version: 2 });
  await remove("감천마을");
  first.resolve(failure());
  expect(await screen.findByText("핀: 태종대, 해운대 / 일정 2")).toBeInTheDocument();
});

test("잇따라 지우다가 앞의 것이 실패하면, 뒤의 것이 지워져도 실패 알림이 남는다", async () => {
  render(room());
  const [first, second] = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()];
  server.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  await remove("태종대");
  await remove("감천마을");
  first.resolve(failure());
  await waitFor(() => expect(toast()).toHaveTextContent("후보지를 지우지 못했어요"));
  await act(async () => second.resolve(Response.json({ success: true, data: { undoId: 5, version: 2 }, error: null })));
  await waitFor(() => expect(onReload).toHaveBeenCalledTimes(2));
  expect(toast()).toHaveTextContent("후보지를 지우지 못했어요");
  accept({ undoId: 6, version: 3 });
  await userEvent.click(screen.getByRole("button", { name: "다시 하기" }));
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 지웠어요"));
});

test("일정에서 옮기는 중에 그 후보지를 지우면, 옮기지 못했다고 알리지 않는다", async () => {
  render(room());
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.click(within(plan()).getAllByRole("button", { name: "태종대 메뉴" })[0]);
  await userEvent.click(screen.getByRole("button", { name: "아래로 옮기기" }));
  accept({ undoId: 5, version: 2 });
  await remove("태종대");
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 지웠어요"));
  await act(async () => resolve(failure(404, "NOT_FOUND")));
  await waitFor(() => expect(onReload).toHaveBeenCalledTimes(2));
  expect(toast()).toHaveTextContent("태종대를 지웠어요");
});

test.each([
  ["태종대", "지우기일정에서도 함께 빠져요"],
  ["해운대", "지우기"],
])("일정에 담긴 곳만 일정에서도 빠진다고 지우기 전에 알린다: %s", async (name, expected) => {
  render(room());
  await openMenu(name);
  expect(menuItem().textContent).toBe(expected);
});

test("지우면 옆 카드로 초점이 가고, 모두 지우면 첫 버튼으로 간다", async () => {
  server.mockImplementation(async () => Response.json({ success: true, data: { undoId: 5, version: 9 }, error: null }));
  render(room());
  const menu = (name: string) => within(folder()).getByRole("button", { name: `${name} 메뉴` });
  await remove("감천마을");
  expect(menu("해운대")).toHaveFocus();
  await remove("해운대");
  expect(menu("태종대")).toHaveFocus();
  await remove("태종대");
  expect(folder()).toContainElement(document.activeElement as HTMLElement);
});

test("보기만 하는 사람에게는 지우기가 보이지 않는다", () => {
  render(room({ myMemberId: 3 }));
  expect(within(folder()).getByText("태종대")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /메뉴|지우기/ })).not.toBeInTheDocument();
});

test("날짜에 담는 중에 그 후보지가 지워지면 일정에도 보이지 않고, 담지 못했다고 알리지 않는다", async () => {
  const onToast = vi.fn();
  const { promise, resolve } = Promise.withResolvers<Response>();
  const { result, rerender } = renderHook((now: RoomState) => useDropPlace({ state: now, onToast, onChanged: onReload }), { initialProps: state });
  server.mockReturnValueOnce(promise);
  act(() => void result.current.drop(3, { dayNumber: 1, beforeItemId: null }));
  expect(result.current.items).toHaveLength(4);
  rerender({ ...state, places: state.places.slice(0, 2) });
  expect(result.current.items).toEqual(state.planItems);
  await act(async () => resolve(failure(404, "NOT_FOUND")));
  await waitFor(() => expect(result.current.saving).toBe(false));
  expect(onToast).not.toHaveBeenCalledWith(expect.objectContaining({ text: "날짜에 담지 못했어요" }));
});
