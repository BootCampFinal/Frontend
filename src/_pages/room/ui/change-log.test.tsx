import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, calls, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

vi.mock("@/widgets/room-map", () => ({ RoomMap: () => null }));

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [{ id: 1, nickname: "영희", role: "VIEWER", status: "ACTIVE" }],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: null, endDate: null },
  folders: [{ id: 11, name: "기본 폴더", isDefault: true }], tags: [], places: [], planItems: [],
} as unknown as RoomState;

test("뷰어도 버튼으로 변경 기록을 열고, 닫으면 초점이 버튼으로 돌아온다", async () => {
  render(<OpenRoom state={state} justCreated={false} onReload={vi.fn()} />);
  expect(calls()).toEqual([]);
  accept({ items: [], hasNext: false });
  const button = screen.getAllByRole("button", { name: "변경 기록" })[0];
  await userEvent.click(button);
  expect(await screen.findByText("아직 바뀐 것이 없어요")).toBeInTheDocument();
  expect(calls()).toEqual(["GET /api/rooms/7/changes"]);
  expect(screen.getByRole("button", { name: "변경 기록 닫기" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("region", { name: "변경 기록" })).not.toBeInTheDocument();
  expect(button).toHaveFocus();
});
