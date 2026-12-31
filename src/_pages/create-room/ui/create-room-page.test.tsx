import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { RoomDraft } from "@/features/create-room";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { CreateRoomPage } from "./create-room-page";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 5), toFake: ["Date"] });
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});
afterEach(() => {
  vi.useRealTimers();
});

const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const pickDay = (day: number) => userEvent.click(screen.getByRole("button", { name: new RegExp(`월 ${day}일`) }));
const nameField = () => screen.getByLabelText("회의실 이름");

const noJourney = { departure: null, destination: null, transport: null };
const createRoom = (
  <RoomDraft>
    <CreateRoomPage />
  </RoomDraft>
);

async function openCreate() {
  const screenShown = render(createRoom);
  await screen.findByRole("dialog", { name: "새 회의실 만들기" });
  return screenShown;
}

test("t07 이름만 적어도 만들어지고 그 회의실이 열린다", async () => {
  await openCreate();
  await userEvent.type(nameField(), " 여수 밤바다 ");
  accept({ id: 8, version: 1 });
  await click("회의실 만들기");
  expect(calls()).toEqual(["POST /api/rooms"]);
  expect(sentBody()).toEqual({ name: "여수 밤바다", description: null, startDate: null, endDate: null, ...noJourney });
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/8?created=1");
});

test("t08 이름을 비우면 보내지 않고 이름 칸으로 간다", async () => {
  await openCreate();
  expect(nameField()).toHaveFocus();
  await click("회의실 만들기");
  expect(screen.getByText("회의실 이름을 적어 주세요.")).toBeInTheDocument();
  expect(nameField()).toHaveFocus();
  expect(server).not.toHaveBeenCalled();
});

test("달력에서 두 날을 고르면 설명과 함께 보낸다", async () => {
  await openCreate();
  await userEvent.type(nameField(), "부산");
  await userEvent.type(screen.getByLabelText("설명"), "해운대 근처");
  await pickDay(30);
  await click("다음 달");
  await pickDay(2);
  expect(screen.getByRole("group", { name: "여행 날짜 · 3박 4일" })).toBeInTheDocument();
  accept({ id: 8, version: 1 });
  await click("회의실 만들기");
  expect(sentBody()).toEqual({
    name: "부산",
    description: "해운대 근처",
    startDate: "2027-01-30",
    endDate: "2027-02-02",
    ...noJourney,
  });
});

test("출발지와 도착지와 교통수단을 고르면 미리 보기 티켓이 바뀌고 함께 보낸다", async () => {
  await openCreate();
  const ticket = () => screen.getByText("방장").closest("[aria-hidden]");
  expect(ticket()).toHaveTextContent("회의실 이름방장출발지 미정도착지 미정날짜 미정1명미정");
  await userEvent.type(nameField(), "부산");
  await userEvent.selectOptions(screen.getByLabelText("출발지"), "서울");
  await userEvent.selectOptions(screen.getByLabelText("도착지"), "부산");
  await click("비행기");
  await click("기차");
  expect(screen.getByRole("button", { name: "비행기" })).toHaveAttribute("aria-pressed", "false");
  expect(ticket()).toHaveTextContent("부산방장출발지 서울기차도착지 부산");
  await click("기차"); // 한 번 더 누르면 정하지 않은 것으로 돌아간다
  expect(ticket()).toHaveTextContent("출발지 서울도착지 부산");
  await userEvent.selectOptions(screen.getByLabelText("출발지"), "미정");
  await click("배");
  accept({ id: 8, version: 1 });
  await click("회의실 만들기");
  expect(sentBody()).toMatchObject({ name: "부산", departure: null, destination: "부산", transport: "SHIP" });
});

test("t11 31일을 고르면 바로 알리고, 돌아오는 날만 다시 골라 30일로 줄일 수 있다", async () => {
  await openCreate();
  await pickDay(1);
  await pickDay(31);
  expect(screen.getByRole("alert")).toHaveTextContent("31일을 골랐어요");
  expect(screen.getByRole("button", { name: "회의실 만들기" })).toBeDisabled();
  await pickDay(30);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("group", { name: "여행 날짜 · 29박 30일" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "회의실 만들기" })).toBeEnabled();
});

test("t12 가는 날보다 이른 날을 누르면 가는 날이 바뀌었다고 알린다", async () => {
  await openCreate();
  await pickDay(20);
  await pickDay(10);
  expect(screen.getByRole("group", { name: "여행 날짜 · 가는 날을 앞당겼어요" })).toBeInTheDocument();
  await pickDay(10);
  expect(screen.getByRole("group", { name: "여행 날짜 · 당일치기" })).toBeInTheDocument();
});

test("t13 가는 날만 고르면 보내지 않고, 날짜를 비우면 보낸다", async () => {
  await openCreate();
  await userEvent.type(nameField(), "부산");
  await pickDay(20);
  await click("회의실 만들기");
  expect(screen.getByRole("alert")).toHaveTextContent("돌아오는 날을 골라 주세요");
  expect(server).not.toHaveBeenCalled();
  await click("아직 못 정했어요");
  accept({ id: 8, version: 1 });
  await click("회의실 만들기");
  expect(sentBody()).toMatchObject({ startDate: null, endDate: null });
});

test("만들지 못하면 적은 내용이 남고 다시 시도할 수 있다", async () => {
  await openCreate();
  await userEvent.type(nameField(), "부산");
  await pickDay(20);
  await pickDay(22);
  refuse(500, "INTERNAL_ERROR");
  await click("회의실 만들기");
  expect(await screen.findByRole("alert")).toHaveTextContent("회의실을 만들지 못했어요");
  expect(nameField()).toHaveValue("부산");
  expect(router.replace).not.toHaveBeenCalled();
  accept({ id: 8, version: 1 });
  await click("다시 시도");
  expect(sentBody()).toMatchObject({ name: "부산", startDate: "2027-01-20", endDate: "2027-01-22" });
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/8?created=1"));
});

test("서버가 날짜를 거절하면 달력 아래에 알린다", async () => {
  await openCreate();
  await userEvent.type(nameField(), "부산");
  refuse(400, "INVALID_INPUT", [{ field: "endDate", reason: "서버 문구" }]);
  await click("회의실 만들기");
  const period = screen.getByRole("group", { name: "여행 날짜" });
  expect(within(period).getByRole("alert")).toHaveTextContent("날짜를 다시 확인해 주세요");
  expect(period).toHaveFocus();
});

test("닫으면 목록으로 돌아가고, 다시 열어도 적은 내용이 남아 있다", async () => {
  const { rerender } = await openCreate();
  await userEvent.type(nameField(), "부산");
  await click("닫기");
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms", { scroll: false });
  rerender(<RoomDraft>{null}</RoomDraft>);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  rerender(createRoom);
  expect(nameField()).toHaveValue("부산");
});

/** 만들기를 누르고 서버의 답을 기다리는 중으로 만든다. 돌려준 함수를 부르면 답이 온다. */
async function createSlowly() {
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.type(nameField(), "부산");
  await click("회의실 만들기");
  return () => act(async () => resolve(Response.json({ success: true, data: { id: 8, version: 1 }, error: null })));
}

test("만드는 중에는 닫기, 바깥 누르기, Esc로 창이 닫히지 않는다", async () => {
  await openCreate();
  const answer = await createSlowly();
  const dialog = screen.getByRole<HTMLDialogElement>("dialog");
  await click("닫기");
  fireEvent.pointerDown(dialog);
  expect(fireEvent(dialog, new Event("cancel", { cancelable: true }))).toBe(false);
  // 크롬은 Esc를 두 번 누르면 막아도 닫는다
  dialog.close();
  fireEvent(dialog, new Event("close"));
  expect(dialog.open).toBe(true);
  expect(router.replace).not.toHaveBeenCalled();
  await answer();
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/8?created=1"));
  expect(calls()).toEqual(["POST /api/rooms"]);
});

test("만들지 못하면 다시 닫을 수 있다", async () => {
  await openCreate();
  await userEvent.type(nameField(), "부산");
  refuse(500, "INTERNAL_ERROR");
  await click("회의실 만들기");
  await screen.findByRole("alert");
  await click("닫기");
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms", { scroll: false });
});

test("만드는 중에 뒤로 가면 나중에 옮겨지지 않고, 다시 열면 비어 있다", async () => {
  const { rerender } = await openCreate();
  const answer = await createSlowly();
  rerender(<RoomDraft>{null}</RoomDraft>);
  await answer();
  expect(router.replace).not.toHaveBeenCalled();
  rerender(createRoom);
  expect(nameField()).toHaveValue("");
});

test("만드는 중에 뒤로 갔다가 다시 열어 새로 적은 내용은 지워지지 않는다", async () => {
  const { rerender } = await openCreate();
  const answer = await createSlowly();
  rerender(<RoomDraft>{null}</RoomDraft>);
  rerender(createRoom);
  await userEvent.clear(nameField());
  await userEvent.type(nameField(), "여수");
  await answer();
  expect(nameField()).toHaveValue("여수");
});
