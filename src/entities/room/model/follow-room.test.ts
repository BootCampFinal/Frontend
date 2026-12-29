import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import { FakeSocket, socket } from "@/shared/lib/fake-socket";
import { followRoom } from "./follow-room";

const onState = vi.fn();
const onProblem = vi.fn();
const settle = () => vi.advanceTimersByTimeAsync(0);
const room = (version: number, name: string, onlineMemberIds = [1]) => ({
  changed: true, version, onlineMemberIds, room: { id: 7, name },
});
const same = (version: number, onlineMemberIds = [1]) => ({ changed: false, version, onlineMemberIds, room: null });
/** 부를 때까지 오지 않는 응답 */
function hold() {
  let arrive: (data: unknown) => void = () => {};
  server.mockReturnValueOnce(
    new Promise((resolve) => (arrive = (data) => resolve(Response.json({ success: true, data, error: null })))),
  );
  return (data: unknown) => arrive(data);
}
const shown = () => onState.mock.lastCall?.[0];
let room7: ReturnType<typeof followRoom>;

async function start() {
  accept(room(5, "부산", [1]));
  room7 = followRoom(7, { onState, onProblem });
  await settle();
  socket().onopen?.();
  socket().send(5);
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", server);
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  server.mockReset();
  onState.mockReset();
  onProblem.mockReset();
});
afterEach(() => {
  room7.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("t77 더 큰 버전을 들었을 때만 새로 받는다", async () => {
  await start();
  expect(calls()).toEqual(["GET /api/rooms/7/state"]);
  accept(room(6, "제주"));
  socket().send(6);
  await settle();
  expect(calls().slice(1)).toEqual(["GET /api/rooms/7/state?since=5"]);
  expect(shown().room.name).toBe("제주");
});

test("t80 접속한 사람은 버전이 그대로여도 바뀐다", async () => {
  await start();
  socket().send(5, [1, 2]);
  expect(shown()).toMatchObject({ onlineMemberIds: [1, 2], room: { name: "부산" } });
  expect(calls()).toHaveLength(1);
});

test("t43 바뀐 것이 없다는 응답이면 가지고 있던 내용을 그대로 둔다", async () => {
  await start();
  accept(same(5, [1, 3]));
  document.dispatchEvent(new Event("visibilitychange"));
  await settle();
  expect(shown()).toMatchObject({ onlineMemberIds: [1, 3], room: { name: "부산" } });
});

test("받는 중에 더 큰 버전을 들으면 끝난 뒤 한 번 더 받고, 접속자는 신호의 것을 쓴다", async () => {
  await start();
  const first = hold();
  socket().send(6, [1, 2]);
  accept(room(7, "강릉", [1]));
  socket().send(7, [1]);
  expect(calls()).toHaveLength(2);
  first(room(6, "제주", [1, 2]));
  await settle();
  expect(calls().slice(1)).toEqual(["GET /api/rooms/7/state?since=5", "GET /api/rooms/7/state?since=6"]);
  expect(onState.mock.calls.map(([state]) => state.onlineMemberIds).slice(-2)).toEqual([[1], [1]]);
  expect(shown().room.name).toBe("강릉");
});

test("t79 끊긴 사이 바뀐 내용을 받는다", async () => {
  await start();
  accept(room(6, "제주"));
  socket().onclose?.();
  await settle();
  expect(shown().room.name).toBe("제주");
});

test("열어 둔 회의실은 잠깐 받지 못해도 그대로 두고, 들어갈 수 없게 되면 알린다", async () => {
  await start();
  refuse(500, "INTERNAL_ERROR");
  socket().onclose?.();
  await settle();
  expect(onProblem).not.toHaveBeenCalled();
  refuse(404, "NOT_FOUND");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(onProblem.mock.calls).toEqual([["closed"]]);
  expect(calls()).toHaveLength(3);
});

test("회의실을 떠나면 연결을 닫고, 늦게 온 응답은 버린다", async () => {
  await start();
  const late = hold();
  socket().send(6);
  room7.stop();
  onState.mockClear();
  late(room(6, "제주"));
  await settle();
  expect(socket().close).toHaveBeenCalled();
  expect(onState).not.toHaveBeenCalled();
});

test("바로 다시 받을 수 있고, 이미 받는 중이면 또 부르지 않는다", async () => {
  await start();
  const arrive = hold();
  room7.reload();
  room7.reload();
  expect(calls().slice(1)).toEqual(["GET /api/rooms/7/state?since=5"]);
  arrive(room(6, "제주"));
  await settle();
  expect(shown().room.name).toBe("제주");
});

test("불러오기 전에 떠나면 연결하지 않는다", async () => {
  accept(room(5, "부산"));
  room7 = followRoom(7, { onState, onProblem });
  room7.stop();
  await settle();
  expect(FakeSocket.all).toHaveLength(0);
});
