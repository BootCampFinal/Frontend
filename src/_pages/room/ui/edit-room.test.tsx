import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

vi.mock("@/widgets/room-map", () => ({ RoomMap: () => null }));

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
const item = (id: number, placeId: number, dayNumber: number | null, position: number) => ({
  id, placeId, dayNumber, position, startTime: null, memo: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [
    { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
    { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
  ],
  room: { id: 7, name: "부산", description: "바다", country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본 폴더", isDefault: true }],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }],
  places: [place(1, "태종대"), place(2, "감천마을"), place(3, "해운대")],
  planItems: [item(41, 1, 1, 0), item(42, 2, 3, 0), item(43, 3, 3, 1)],
} as unknown as RoomState;

const withRoom = (changed: Partial<RoomState["room"]>, rest: Partial<RoomState> = {}) => ({ ...state, ...rest, room: { ...state.room, ...changed } });
const screenOf = (now: RoomState) => <OpenRoom state={now} justCreated={false} onReload={onReload} />;
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const dialog = () => screen.getByRole("dialog");
const nameInput = () => screen.getByRole("textbox", { name: "회의실 이름" });
const memo = () => screen.getByRole("textbox", { name: "설명" });
const toast = () => screen.getAllByRole("status").at(-1);
const day = (number: number) => press(new RegExp(`2027년 2월 ${number}일`));
const days = () => within(screen.getByRole("region", { name: "일정" })).getAllByRole("heading", { level: 3 }).map((each) => each.textContent);
const saved = (movedItemCount = 0, version = 2) => accept({ id: 7, version, movedItemCount, skippedFields: [] });

test("이름을 고치면 저장 버튼 없이 이름만 저장한다", async () => {
  const view = render(screenOf(state));
  await press("회의실 이름 고치기");
  expect(nameInput()).toHaveFocus();
  saved();
  await userEvent.type(nameInput(), " 여행 ");
  await waitFor(() => expect(calls()).toEqual(["PATCH /api/rooms/7"]));
  expect(sentBody()).toEqual({ name: "부산 여행" });
  expect(await within(dialog()).findByText("저장됨")).toBeInTheDocument();
  expect(onReload).toHaveBeenCalledOnce();
  view.rerender(screenOf(withRoom({ name: "부산 여행" }, { version: 2 })));
  await press("닫기");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("부산 여행");
  expect(server).toHaveBeenCalledOnce();
});

test("적고 바로 닫아도 저장을 마친 뒤 닫힌다", async () => {
  render(screenOf(state));
  await press("회의실 설정");
  saved();
  fireEvent.change(memo(), { target: { value: "" } });
  await press("닫기");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(sentBody()).toEqual({ description: null }); // 비우면 null을 보낸다
});

test("출발지와 교통수단은 고르는 대로 저장한다", async () => {
  render(screenOf(withRoom({ departure: "서울", destination: "독도", transport: "TRAIN" })));
  await press("회의실 설정");
  expect(screen.getByRole("button", { name: "기차" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByLabelText("도착지")).toHaveValue("독도"); // 목록에 없는 곳도 그대로 보인다
  saved();
  await userEvent.selectOptions(screen.getByLabelText("출발지"), "미정");
  await press("배");
  await press("닫기");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(sentBody()).toEqual({ departure: null, transport: "SHIP" });
});

test("이름을 비우면 저장하지 않고 알리고, 그대로 닫으면 원래 이름이 남는다", async () => {
  render(screenOf(state));
  await press("회의실 설정");
  await userEvent.clear(nameInput());
  expect(within(dialog()).getByText(/회의실 이름을 적어 주세요. 지금 닫으면/)).toBeInTheDocument();
  await press("닫기");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(toast()).toHaveTextContent("저장하지 못한 것은 고치기 전으로 돌렸어요");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("부산");
  expect(server).not.toHaveBeenCalled();
});

test("저장하지 못하면 알리고, 다시 저장할 수 있다", async () => {
  render(screenOf(state));
  await press("회의실 설정");
  refuse(500, "INTERNAL_ERROR");
  fireEvent.change(nameInput(), { target: { value: "제주" } });
  expect(await within(dialog()).findByText("저장하지 못했어요")).toBeInTheDocument();
  expect(nameInput()).toHaveValue("제주");
  saved();
  await press("다시 저장하기");
  expect(await within(dialog()).findByText("저장됨")).toBeInTheDocument();
  expect(sentBody()).toEqual({ name: "제주" });
});

test("저장하지 못한 채 닫으면 고치기 전으로 돌아가고 알린다", async () => {
  render(screenOf(state));
  await press("회의실 설정");
  refuse(500, "INTERNAL_ERROR");
  fireEvent.change(nameInput(), { target: { value: "제주" } });
  await press("닫기"); // 닫으려다 실패하면 창이 남아 이유를 보인다
  expect(await within(dialog()).findByText("저장하지 못했어요")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("button", { name: "닫기" })).toBeEnabled());
  server.mockClear();
  await press("닫기");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(toast()).toHaveTextContent("고치기 전으로 돌렸어요");
  await press("회의실 설정");
  expect(nameInput()).toHaveValue("부산");
  expect(server).not.toHaveBeenCalled(); // 버린 것을 뒤늦게 저장하지 않는다
});

test("입력 중인 칸은 다른 사람이 고쳐도 덮지 않고, 다른 칸은 바로 바뀐다", async () => {
  const view = render(screenOf(state));
  await press("회의실 설정");
  view.rerender(screenOf(withRoom({ name: "제주", description: "귤" }, { version: 2 })));
  expect(nameInput()).toHaveValue("부산"); // 초점이 있다
  expect(memo()).toHaveValue("귤");
});

test("t14 3일을 2일로 줄이기 전에 옮겨질 수를 알리고, 줄인 뒤에는 날짜 미정 칸에 있다", async () => {
  const view = render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await day(6);
  expect(screen.getByRole("button", { name: "돌아오는 날을 골라 주세요" })).toBeDisabled();
  await day(7);
  expect(within(dialog()).getByText("3일차에 담은 2곳은 날짜 미정 칸으로 옮겨요")).toBeInTheDocument();
  expect(server).not.toHaveBeenCalled();
  saved(2);
  await press("1박 2일로 바꾸기");
  await waitFor(() => expect(toast()).toHaveTextContent("여행 날짜를 바꿨어요. 2곳은 날짜 미정 칸으로 옮겼어요"));
  expect(sentBody()).toEqual({ startDate: "2027-02-06", endDate: "2027-02-07" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(onReload).toHaveBeenCalledOnce();
  view.rerender(screenOf(withRoom({ endDate: "2027-02-07" }, { version: 2, planItems: [item(41, 1, 1, 0), item(42, 2, null, 0), item(43, 3, null, 1)] as RoomState["planItems"] })));
  expect(days()).toEqual(["날짜 미정2곳 남았어요", "1일차 2월 6일 토", "2일차 2월 7일 일"]);
});

test("t15 기간을 늘리면 옮길 것이 없고 빈 날이 생긴다", async () => {
  const view = render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await day(6);
  await day(9);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  saved();
  await press("3박 4일로 바꾸기");
  await waitFor(() => expect(toast()).toHaveTextContent(/^여행 날짜를 바꿨어요$/));
  view.rerender(screenOf(withRoom({ endDate: "2027-02-09" }, { version: 2 })));
  expect(days()).toHaveLength(4);
});

test("t58 기간을 없애면 날짜에 담은 것을 모두 옮긴다고 알리고 둘 다 null로 보낸다", async () => {
  render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await press("아직 못 정했어요");
  expect(within(dialog()).getByText("날짜에 담은 3곳은 날짜 미정 칸으로 옮겨요")).toBeInTheDocument();
  saved(3);
  await press("날짜 없애기");
  await waitFor(() => expect(toast()).toHaveTextContent("여행 날짜를 없앴어요. 3곳은"));
  expect(sentBody()).toEqual({ startDate: null, endDate: null });
});

test("30일을 넘으면 저장하기 전에 알린다", async () => {
  render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await day(1);
  await press("다음 달");
  await press(/2027년 3월 31일/);
  expect(within(dialog()).getByText("59일을 골랐어요")).toBeInTheDocument();
  expect(within(dialog()).queryByText(/옮겨요/)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "날짜 바꾸기" })).toBeDisabled();
});

test("날짜를 저장하지 못하면 알리고 날짜 칸은 그대로다", async () => {
  render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await day(6);
  await day(7);
  refuse(500, "INTERNAL_ERROR");
  await press("1박 2일로 바꾸기");
  expect(await within(dialog()).findByText("날짜를 바꾸지 못했어요")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "일정" })).getByText(/3일차/)).toBeInTheDocument();
  saved(2);
  await press("다시 시도");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("저장하는 동안에는 한 번만 보내고 창이 닫히지 않는다", async () => {
  render(screenOf(state));
  await press("여행 날짜 바꾸기");
  await day(6);
  await day(7);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await press("1박 2일로 바꾸기");
  await press("바꾸는 중…");
  expect(screen.getByRole("button", { name: "닫기" })).toBeDisabled();
  expect(server).toHaveBeenCalledOnce();
  await act(async () => resolve(Response.json({ success: true, data: { id: 7, version: 2, movedItemCount: 2, skippedFields: [] }, error: null })));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("설정 창에서 날짜 창을 열었다가 그만두면 설정 창으로 돌아온다", async () => {
  render(screenOf(state));
  await press("회의실 설정");
  await userEvent.click(within(dialog()).getByRole("button", { name: "여행 날짜 바꾸기" }));
  await press("그만두기");
  expect(nameInput()).toBeInTheDocument();
  await press("닫기");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("날짜를 정하지 않은 회의실에서는 날짜 정하기로 연다", async () => {
  render(screenOf(withRoom({ startDate: null, endDate: null }, { planItems: [] })));
  await press("날짜 정하기");
  expect(dialog()).toHaveAccessibleName("여행 날짜 정하기");
  expect(screen.getByRole("button", { name: "날짜 바꾸기" })).toBeDisabled();
});

test("보기만 하는 사람에게는 고치는 버튼이 없다", () => {
  render(screenOf(withRoom({}, { myMemberId: 3 })));
  expect(screen.queryByRole("button", { name: /회의실 설정|이름 고치기|여행 날짜/ })).not.toBeInTheDocument();
});

test("날짜를 고르는 사이 보기만 하게 되면 창이 닫힌다", async () => {
  const view = render(screenOf(state));
  await press("여행 날짜 바꾸기");
  view.rerender(screenOf(withRoom({}, { myMemberId: 3 })));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
