import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomMap } from "@/widgets/room-map";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

/** 지도 대신 핀 이름만 적는다. 지도는 room-map의 테스트에서 본다. */
vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ places, planItems, onFilter }: ComponentProps<typeof RoomMap>) => (
    <>
      <p>{`핀: ${places.map(({ name }) => name).join(", ")} / 일정 ${planItems.length}`}</p>
      <button onClick={() => onFilter({ day: 1 })}>첫날만</button>
    </>
  ),
}));

const onReload = vi.fn();
beforeEach(() => {
  server.mockReset();
  onReload.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", server);
});

const place = (id: number, name: string, folderId: number) => ({
  id, name, folderId, tagId: 21, address: null, latitude: 33, longitude: 126, description: null, source: "TOUR_API",
  publicPlaceId: id, createdByNickname: "영희",
});
const item = (id: number, placeId: number, dayNumber: number) => ({
  id, placeId, dayNumber, position: 0, startTime: null, memo: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [
    { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
    { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
  ],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [
    { id: 11, name: "기본 폴더", isDefault: true },
    { id: 12, name: "바다", isDefault: false },
    { id: 13, name: "빈 폴더", isDefault: false },
  ],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }],
  places: [place(1, "태종대", 12), place(2, "해운대", 12), place(3, "광안리", 12), place(4, "부산역", 11)],
  planItems: [item(41, 1, 1), item(42, 1, 2), item(43, 4, 1)],
} as unknown as RoomState;

const room = (changed: Partial<RoomState> = {}) => <OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={onReload} />;
const failure = () =>
  Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR", message: "", fieldErrors: [] } }, { status: 500 });
const plan = () => screen.getByRole("region", { name: "일정" });
const chip = (name: string) => within(screen.getByRole("group", { name: "폴더" })).queryByRole("button", { name });
const toast = () => screen.getAllByRole("status").at(-1);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
/** 폴더를 고르고 한 번 더 눌러 이름 바꾸기 창에서 「폴더 지우기」를 누른다. */
async function askToDelete(name: string) {
  await userEvent.click(chip(name)!);
  await userEvent.click(chip(name)!);
  await press("폴더 지우기");
}
const everything = () => {
  expect(chip("바다")).toBeInTheDocument();
  expect(screen.getByText("핀: 태종대, 해운대, 광안리, 부산역 / 일정 3")).toBeInTheDocument();
  expect(within(plan()).getAllByText("태종대")).toHaveLength(2);
};
const without = () => {
  expect(chip("바다")).not.toBeInTheDocument();
  expect(screen.getByText("핀: 부산역 / 일정 1")).toBeInTheDocument();
  expect(within(plan()).queryByText("태종대")).not.toBeInTheDocument();
  expect(screen.getByRole("list", { name: "담은 곳" })).toHaveTextContent(/^부산역[^태해광]*$/);
};

test("t35 후보지 3개가 든 폴더를 지우면 먼저 묻고, 확인하면 3개가 목록, 일정, 지도에서 사라진다", async () => {
  const view = render(room());
  await askToDelete("바다");
  const dialog = screen.getByRole("dialog", { name: "‘바다’ 폴더를 지울까요?" });
  expect(dialog).toHaveTextContent("폴더와 후보지 3곳이 함께 지워져요.일정에 담은 곳은 일정에서도 빠져요.");
  everything();
  expect(server).not.toHaveBeenCalled();

  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.click(within(dialog).getByRole("button", { name: "폴더 지우기" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  without(); // 저장을 기다리지 않는다
  expect(chip("전체")).toHaveFocus();
  expect(chip("전체")).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("banner")).toHaveTextContent("저장하는 중");
  resolve(Response.json({ success: true, data: { undoId: 5, version: 3 }, error: null }));
  await waitFor(() => expect(toast()).toHaveTextContent("‘바다’ 폴더를 지웠어요"));
  expect(calls()).toEqual(["DELETE /api/rooms/7/folders/12"]);
  view.rerender(room({ version: 2 })); // 지우기 전 상태가 늦게 와도 다시 나타나지 않는다
  without();
  view.rerender(room({ version: 3 })); // 그 뒤의 상태는 온 그대로 보인다
  everything();
});

test.each(["그대로 두기", "닫기"])("지울지 물을 때 「%s」를 누르면 그대로다", async (name) => {
  render(room());
  await askToDelete("바다");
  await press(name);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  everything();
  expect(server).not.toHaveBeenCalled();
});

test("빈 폴더는 묻지 않고 바로 지운다", async () => {
  render(room());
  accept({ undoId: 5, version: 2 });
  await askToDelete("빈 폴더");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(chip("빈 폴더")).not.toBeInTheDocument();
  await waitFor(() => expect(toast()).toHaveTextContent("‘빈 폴더’ 폴더를 지웠어요"));
  everything();
});

test("지도에서 골라 보느라 숨은 후보지도 함께 지워진다고 센다", async () => {
  render(room());
  await press("첫날만");
  await askToDelete("바다");
  expect(screen.getByRole("dialog")).toHaveTextContent("후보지 3곳이");
});

test("지우지 못하면 폴더와 후보지가 다시 나타나고, 다시 하기로 지울 수 있다", async () => {
  render(room());
  refuse(500, "INTERNAL_ERROR");
  await askToDelete("바다");
  await press("폴더 지우기");
  await waitFor(() => expect(toast()).toHaveTextContent("폴더를 지우지 못했어요"));
  everything();
  expect(chip("전체")).toHaveAttribute("aria-pressed", "true");
  accept({ undoId: 5, version: 2 });
  await press("다시 하기");
  await waitFor(() => expect(toast()).toHaveTextContent("‘바다’ 폴더를 지웠어요"));
  without();
});

test("다른 사람이 먼저 지웠으면 지운 것으로 보고, 묻는 중이었으면 창이 닫힌다", async () => {
  const view = render(room());
  refuse(404, "NOT_FOUND");
  await askToDelete("바다");
  await press("폴더 지우기");
  await waitFor(() => expect(toast()).toHaveTextContent("‘바다’ 폴더를 지웠어요"));
  without();
  view.unmount();

  const { rerender } = render(room());
  await askToDelete("바다");
  rerender(room({ version: 2, folders: state.folders.filter(({ id }) => id !== 12), places: state.places.slice(3) }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  rerender(room({ version: 3 })); // 그 사람이 되돌려도 창이 다시 열리지 않는다
  expect(chip("바다")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("잇따라 지우다가 앞의 것이 실패하면, 뒤의 것이 지워져도 실패 알림이 남는다", async () => {
  render(room());
  const [first, second] = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()];
  server.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  await askToDelete("바다");
  await press("폴더 지우기");
  await askToDelete("빈 폴더");
  first.resolve(failure());
  await waitFor(() => expect(toast()).toHaveTextContent("폴더를 지우지 못했어요"));
  await act(async () => second.resolve(Response.json({ success: true, data: { undoId: 5, version: 2 }, error: null })));
  await waitFor(() => expect(onReload).toHaveBeenCalledTimes(2));
  expect(toast()).toHaveTextContent("폴더를 지우지 못했어요");
  everything();
  expect(chip("빈 폴더")).not.toBeInTheDocument();
});

test("기억한 폴더를 지웠으면 다음에는 기본 폴더에 담는다", async () => {
  localStorage.setItem("mijeong.folder.7", "12");
  render(room());
  accept({ undoId: 5, version: 2 });
  await askToDelete("바다");
  await press("폴더 지우기");
  await press("장소 검색");
  const found = { publicPlaceId: 9, name: "협재해수욕장", address: null, latitude: 33, longitude: 126, alreadyAdded: false };
  accept({ items: [found], hasNext: false });
  await userEvent.type(screen.getByRole("textbox", { name: "장소 이름" }), "협재");
  expect(await screen.findByRole("combobox", { name: "담을 폴더" })).toHaveDisplayValue("기본 폴더");
  accept({ id: 31, version: 3 });
  await press("협재해수욕장 담기");
  expect(sentBody()).toEqual({ type: "PUBLIC", publicPlaceId: 9, folderId: 11 });
});

test("t36 기본 폴더와 새로 만드는 폴더에는 지우기 버튼이 없고, 보기만 하는 사람은 지울 수 없다", async () => {
  const view = render(room());
  expect(chip("기본 폴더")).not.toBeInTheDocument();
  await press("새 폴더 만들기");
  expect(screen.queryByRole("button", { name: "폴더 지우기" })).not.toBeInTheDocument();
  view.unmount();

  render(room({ myMemberId: 3 }));
  await userEvent.click(chip("바다")!);
  await userEvent.click(chip("바다")!);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "폴더 지우기" })).not.toBeInTheDocument();
});
