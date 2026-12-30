import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

vi.mock("@/widgets/room-map", () => ({ RoomMap: () => null }));
const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const onReload = vi.fn();
beforeEach(() => {
  server.mockReset();
  onReload.mockReset();
  router.replace.mockReset();
  vi.stubGlobal("fetch", server);
});

const people = [
  { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
  { id: 2, nickname: "철수", role: "EDITOR", status: "ACTIVE" },
  { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
];
const screenOf = (name = "부산 2박", changed: Record<string, unknown> = {}) => {
  const state = {
    version: 1, onlineMemberIds: [], myMemberId: 1, members: people, editRequests: [], myEditRequest: null,
    room: { id: 7, name, description: null, country: "KR", linkRole: "VIEWER", startDate: null, endDate: null },
    folders: [{ id: 11, name: "기본 폴더", isDefault: true }], tags: [], places: [], planItems: [], ...changed,
  };
  return <OpenRoom state={state as unknown as RoomState} justCreated={false} onReload={onReload} />;
};
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const dialog = () => screen.getByRole("dialog");
const typed = () => screen.getByRole("textbox", { name: /똑같이 적어 주세요/ });
const deleteButton = () => within(dialog()).getByRole("button", { name: "삭제하기" });
async function ask() {
  await press("회의실 설정");
  await press("회의실 삭제하기");
}

test("이름을 글자까지 똑같이 적어야 버튼이 켜지고, 지우면 내 회의실로 간다 (T-16)", async () => {
  render(screenOf());
  await ask();
  expect(dialog()).toHaveTextContent("되돌릴 수 없어요. 일행 2명도 더는 볼 수 없어요.");
  expect(typed()).toHaveFocus();
  for (const wrong of ["부산 2", "부산 2박 ", "부산2박"]) {
    await userEvent.clear(typed());
    await userEvent.type(typed(), `${wrong}{Enter}`);
    expect(deleteButton()).toBeDisabled();
  }
  expect(server).not.toHaveBeenCalled();

  await userEvent.clear(typed());
  await userEvent.type(typed(), "부산 2박");
  accept(null);
  await userEvent.click(deleteButton());
  expect(calls()).toEqual(["POST /api/rooms/7/delete"]);
  expect(sentBody()).toEqual({ name: "부산 2박" });
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/rooms"));
});

test("지우는 동안 다시 눌러도 한 번만 보내고 창이 닫히지 않는다", async () => {
  render(screenOf());
  await ask();
  await userEvent.type(typed(), "부산 2박");
  server.mockReturnValueOnce(new Promise(() => {}));
  await userEvent.dblClick(deleteButton());
  await userEvent.type(typed(), "{Enter}");
  expect(server).toHaveBeenCalledOnce();
  expect(within(dialog()).getByRole("button", { name: "삭제하는 중…" })).toBeDisabled();
  expect(within(dialog()).getByRole("button", { name: "닫기" })).toBeDisabled();
});

test("지우지 못하면 알리고 다시 누를 수 있다. 이미 지워졌으면 지운 것과 같다", async () => {
  render(screenOf());
  await ask();
  await userEvent.type(typed(), "부산 2박");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(deleteButton());
  expect(await screen.findByText("회의실을 삭제하지 못했어요")).toBeInTheDocument();
  expect(router.replace).not.toHaveBeenCalled();
  refuse(404, "NOT_FOUND");
  await userEvent.click(deleteButton());
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/rooms"));
});

test("그사이 이름이 바뀌었으면 알리고 새 이름을 적게 한다", async () => {
  const view = render(screenOf());
  await ask();
  await userEvent.type(typed(), "부산 2박");
  refuse(400, "INVALID_INPUT");
  await userEvent.click(deleteButton());
  expect(await screen.findByText("회의실 이름이 바뀌었어요")).toBeInTheDocument();
  expect(onReload).toHaveBeenCalledOnce();

  view.rerender(screenOf("부산 3박"));
  expect(screen.getByText("회의실 이름이 바뀌었어요")).toBeInTheDocument();
  expect(deleteButton()).toBeDisabled();
  await userEvent.clear(typed());
  expect(typed()).toHaveAttribute("placeholder", "부산 3박");
  await userEvent.type(typed(), "부산 3박");
  expect(screen.queryByText("회의실 이름이 바뀌었어요")).not.toBeInTheDocument();
  expect(deleteButton()).toBeEnabled();
});

test("그만두면 지우지 않고 설정 창으로 돌아온다. 혼자면 일행 이야기를 하지 않는다", async () => {
  render(screenOf("부산 2박", { members: [people[0]] }));
  await ask();
  expect(dialog()).not.toHaveTextContent("일행");
  await press("그만두기");
  expect(screen.getByRole("heading", { name: "회의실 설정" })).toBeInTheDocument();
  expect(server).not.toHaveBeenCalled();
});

test("방장이 아니면 회의실 삭제가 보이지 않는다", async () => {
  render(screenOf("부산 2박", { myMemberId: 2 }));
  await press("회의실 설정");
  expect(screen.queryByText("회의실 삭제")).not.toBeInTheDocument();
});
