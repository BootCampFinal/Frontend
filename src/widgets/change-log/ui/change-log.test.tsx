import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { memberColor } from "@/entities/room";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import type { Change } from "../api/fetch-changes";
import { ChangeLog } from "./change-log";

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const change = (id: number, changed: Partial<Change> = {}): Change => ({
  id, memberId: 1, nickname: "영희", action: "CREATE", targetType: "PLACE", targetId: id, targetName: `장소 ${id}`,
  field: null, oldValue: null, newValue: null, changedAt: new Date().toISOString(), ...changed,
});
/** `from`부터 `to`까지, 최근 것부터 */
const changes = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, index) => change(from - index));
const members = [{ id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" }];
const log = (version = 1) => <ChangeLog roomId={7} version={version} members={members} onClose={vi.fn()} />;
const shown = () => screen.getAllByRole("listitem").map((row) => Number(/장소 (\d+)/.exec(row.textContent)?.[1]));
const range = (from: number, to: number) => changes(from, to).map(({ id }) => id);

test("바꾼 사람과 때, 전 값과 새 값이 보인다", async () => {
  accept({ items: [change(3, { action: "UPDATE", targetType: "PLAN_ITEM", field: "memo", oldValue: "점심", newValue: "산책" })], hasNext: false });
  render(log());
  const row = await screen.findByRole("listitem");
  expect(row).toHaveTextContent("영희 님이 메모를 바꿨어요");
  expect(row).toHaveTextContent("장소 3 · 점심 → 산책");
  expect(row).toHaveTextContent("방금 전");
  expect(screen.getByRole("region", { name: "오늘" })).toContainElement(row);
  expect(screen.queryByRole("button", { name: "더 보기" })).not.toBeInTheDocument();
});

test("닉네임이 같아도 사람마다 얼굴 색이 다르고, 나간 사람은 회색이다", async () => {
  accept({ items: [change(3, { memberId: 2 }), change(2), change(1, { memberId: 9 })], hasNext: false });
  const twins = [...members, { id: 2, nickname: "영희", role: "EDITOR", status: "ACTIVE" }];
  render(<ChangeLog roomId={7} version={1} members={twins} onClose={vi.fn()} />);
  await screen.findAllByRole("listitem");
  const [second, first, gone] = screen.getAllByText("영");
  expect(first).toHaveStyle({ backgroundColor: memberColor(0) });
  expect(second).toHaveStyle({ backgroundColor: memberColor(1) });
  expect(gone).toHaveClass("bg-line");
});

test("50개가 넘으면 마지막 기록 앞의 것을 더 본다", async () => {
  accept({ items: changes(80, 31), hasNext: true });
  render(log());
  const more = await screen.findByRole("button", { name: "더 보기" });
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(more);
  expect(await screen.findByRole("alert")).toHaveTextContent("더 불러오지 못했어요");
  accept({ items: changes(30, 1), hasNext: false });
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByText("장소 1")).toBeInTheDocument();
  expect(shown()).toEqual(range(80, 1));
  expect(calls().at(-1)).toBe("GET /api/rooms/7/changes?before=31");
  expect(screen.queryByRole("button", { name: /더 보기|다시 시도/ })).not.toBeInTheDocument();
});

test("펼쳐 둔 채로 바뀌어도 겹치거나 빠지지 않는다", async () => {
  accept({ items: changes(80, 31), hasNext: true });
  const { rerender } = render(log());
  accept({ items: changes(30, 11), hasNext: true });
  await userEvent.click(await screen.findByRole("button", { name: "더 보기" }));
  await screen.findByText("장소 11");

  accept({ items: changes(82, 33), hasNext: true });
  rerender(log(2));
  expect(await screen.findByText("장소 82")).toBeInTheDocument();
  expect(shown()).toEqual(range(82, 11));

  // 한 쪽보다 많이 늘면 사이가 비므로 첫 쪽만 남기고 다시 펼치게 한다
  accept({ items: changes(200, 151), hasNext: true });
  rerender(log(3));
  expect(await screen.findByText("장소 200")).toBeInTheDocument();
  expect(shown()).toEqual(range(200, 151));
  expect(screen.getByRole("button", { name: "더 보기" })).toBeInTheDocument();
});

test("새로 받지 못해도 보던 기록은 그대로다", async () => {
  accept({ items: changes(2, 1), hasNext: false });
  const { rerender } = render(log());
  await screen.findByText("장소 2");
  refuse(500, "INTERNAL_ERROR");
  rerender(log(2));
  await vi.waitFor(() => expect(calls()).toHaveLength(2));
  expect(shown()).toEqual([2, 1]);
});

test("불러오는 중, 실패, 비었을 때를 알린다", async () => {
  refuse(500, "INTERNAL_ERROR");
  render(log());
  expect(screen.getByRole("status")).toHaveTextContent("변경 기록을 불러오는 중이에요.");
  expect(await screen.findByText("변경 기록을 불러오지 못했어요")).toBeInTheDocument();
  accept({ items: [], hasNext: false });
  await userEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
  expect(await screen.findByText("아직 바뀐 것이 없어요")).toBeInTheDocument();
});
