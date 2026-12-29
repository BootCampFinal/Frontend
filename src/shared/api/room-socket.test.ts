import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { FakeSocket, socket } from "@/shared/lib/fake-socket";
import { ApiError } from "./client";
import { connectRoom, type RoomSignal } from "./room-socket";

const onSignal = vi.fn<(signal: RoomSignal) => boolean>();
const refresh = vi.fn<() => Promise<unknown>>();
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const look = (visible: boolean) => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(!visible);
  document.dispatchEvent(new Event("visibilitychange"));
};
let leave: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  onSignal.mockReset().mockReturnValue(false);
  refresh.mockReset().mockResolvedValue(null);
  leave = connectRoom(7, { onSignal, refresh });
});

afterEach(() => {
  leave();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("화면과 같은 주소로 연결하고 받은 신호를 넘긴다", () => {
  expect(socket().url.href).toBe(`ws://${window.location.host}/api/rooms/7/ws`);
  socket().onopen?.();
  socket().send(129);
  expect(onSignal).toHaveBeenCalledWith({ version: 129, onlineMemberIds: [1] });
  expect(refresh).not.toHaveBeenCalled();
});

test("t79_끊기면 최신 내용을 받고 다시 연결해 지금 버전을 듣는다", async () => {
  socket().onopen?.();
  socket().onclose?.();
  expect(refresh).toHaveBeenCalledTimes(1);
  await wait(1_000);
  expect(FakeSocket.all).toHaveLength(2);
  socket().onopen?.();
  socket().send(130);
  expect(onSignal).toHaveBeenLastCalledWith({ version: 130, onlineMemberIds: [1] });
});

test("끊긴 동안 3초마다 확인하고, 다시 이어지면 멈춘다", async () => {
  socket().onclose?.();
  await wait(6_000); // 두 번째 연결은 열리지 않은 채로 둔다
  expect(refresh).toHaveBeenCalledTimes(3);
  socket().onopen?.();
  await wait(30_000);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test("확인하는 사이에 이어져도 3초마다 부르기를 멈춘다", async () => {
  socket().onclose?.();
  await wait(1_000);
  let finish = () => {};
  refresh.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
  await wait(2_000);
  socket().onopen?.();
  finish();
  await wait(30_000);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("연결에 실패할 때마다 간격을 1초부터 30초까지 늘린다", async () => {
  for (const seconds of [1, 2, 4, 8, 16, 30, 30]) {
    const before = FakeSocket.all.length;
    socket().onclose?.();
    await wait(seconds * 1_000 - 1);
    expect(FakeSocket.all).toHaveLength(before);
    await wait(1);
    expect(FakeSocket.all).toHaveLength(before + 1);
  }
});

test("서버에 닿지 않으면 연결은 미루고 확인만 되풀이한다", async () => {
  refresh.mockRejectedValue(new ApiError(0, "NETWORK_ERROR", ""));
  socket().onclose?.();
  await wait(9_000);
  expect(refresh).toHaveBeenCalledTimes(4);
  expect(FakeSocket.all).toHaveLength(1);
  refresh.mockResolvedValue(null);
  await wait(4_000);
  expect(FakeSocket.all).toHaveLength(2);
});

test.each([
  [401, "AUTH_REQUIRED"],
  [404, "NOT_FOUND"],
])("%i이면 들어갈 수 없으므로 더 시도하지 않는다", async (status, code) => {
  refresh.mockRejectedValue(new ApiError(status, code, ""));
  socket().onclose?.();
  await wait(60_000);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(FakeSocket.all).toHaveLength(1);
});

test("창을 보고 있지 않으면 알리지 않다가, 돌아오면 바로 받는다", async () => {
  socket().onopen?.();
  look(false);
  socket().send(130);
  expect(onSignal).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  look(true);
  expect(refresh).toHaveBeenCalledTimes(1);
  await wait(30_000);
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("보고 있지 않을 때 끊기면 돌아온 뒤에 다시 연결한다", async () => {
  socket().onopen?.();
  look(false);
  socket().onclose?.();
  await wait(60_000);
  expect(refresh).not.toHaveBeenCalled();
  look(true);
  await wait(1_000);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(FakeSocket.all).toHaveLength(2);
});

test("회의실을 떠나면 연결을 닫고 다시 연결하지 않는다", async () => {
  socket().onopen?.();
  leave();
  expect(socket().close).toHaveBeenCalled();
  socket().send(131);
  look(true);
  await wait(60_000);
  expect(onSignal).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  expect(FakeSocket.all).toHaveLength(1);
});

test("확인하는 사이에 떠나도 다시 연결하지 않는다", async () => {
  socket().onclose?.();
  leave();
  await wait(60_000);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(FakeSocket.all).toHaveLength(1);
});

test("새 내용이 있다는 신호면 받고, 실패하면 이어진 채로 3초 뒤에 다시 받는다", async () => {
  socket().onopen?.();
  onSignal.mockReturnValue(true);
  refresh.mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", ""));
  socket().send(130);
  expect(refresh).toHaveBeenCalledTimes(1);
  await wait(3_000);
  expect(refresh).toHaveBeenCalledTimes(2);
  await wait(30_000);
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(FakeSocket.all).toHaveLength(1);
});
