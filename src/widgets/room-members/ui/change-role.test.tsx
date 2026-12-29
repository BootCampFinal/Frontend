import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { InviteDialog } from "./invite-dialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const members = [
  { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
  { id: 2, nickname: "철수", role: "VIEWER", status: "ACTIVE" },
  { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
];
const asked = [{ id: 5, memberId: 3, createdAt: "2026-12-24T06:00:00Z" }];
const usable = { code: "Xk3v9Qp2", expired: false, linkRole: "VIEWER" };
const onChanged = vi.fn();
const dialog = ({ version = 5, now = members, editRequests = asked, myMemberId = 1 } = {}) => (
  <InviteDialog
    roomId={7}
    {...{ version, members: now, editRequests, myMemberId, onlineMemberIds: [1], onClose: vi.fn(), onChanged }}
  />
);
const open = async (options?: Parameters<typeof dialog>[0]) => {
  accept(usable);
  const view = render(dialog(options));
  await screen.findByRole("textbox", { name: "초대 링크" });
  return view;
};
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => userEvent.click(button(name));
const has = (name: string) => screen.queryByRole("button", { name }) !== null;
const roles = () =>
  within(screen.getByRole("region", { name: /일행/ })).getAllByRole("listitem").map((item) => item.textContent?.match(/방장|편집자|뷰어|요청/)?.[0]);

beforeEach(() => {
  server.mockReset();
  onChanged.mockReset();
  vi.stubGlobal("fetch", server);
});

test("방장이 요청을 허용하면 바로 편집자로 보이고, 회의실 상태를 다시 받는다", async () => {
  const { rerender } = await open();
  expect(roles()).toEqual(["방장", "뷰어", "요청"]);
  accept({ id: 5, version: 6 });
  await press("민수 님의 요청 허용");
  expect(calls().at(-1)).toBe("PATCH /api/rooms/7/edit-requests/5");
  expect(sentBody()).toEqual({ approve: true });
  expect(roles()).toEqual(["방장", "뷰어", "편집자"]);
  expect(onChanged).toHaveBeenCalledOnce();

  // 다시 받은 상태가 더 새것이면 그것을 따른다
  rerender(dialog({ version: 7, editRequests: [] }));
  expect(roles()).toEqual(["방장", "뷰어", "뷰어"]);
});

test("거절하면 뷰어로 남고, 다시 요청하면 또 보인다 (T-25)", async () => {
  const { rerender } = await open();
  accept({ id: 5, version: 6 });
  await press("민수 님의 요청 거절");
  expect(sentBody()).toEqual({ approve: false });
  expect(roles()).toEqual(["방장", "뷰어", "뷰어"]);
  rerender(dialog({ version: 7, editRequests: [{ ...asked[0], id: 6 }] }));
  expect(roles()).toEqual(["방장", "뷰어", "요청"]);
});

test("답을 저장하지 못하면 알리고, 그사이 끝난 요청이면 알리지 않고 치운다", async () => {
  await open();
  refuse(500, "INTERNAL_ERROR");
  await press("민수 님의 요청 허용");
  expect(await screen.findByRole("alert")).toHaveTextContent("권한을 바꾸지 못했어요");
  expect(roles()).toEqual(["방장", "뷰어", "요청"]);
  refuse(409, "CONFLICT");
  await press("민수 님의 요청 허용");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(roles()).toEqual(["방장", "뷰어", "뷰어"]);
  expect(onChanged).toHaveBeenCalledOnce();
});

test("요청이 없어도 권한을 바꿀 수 있고, 실패하면 창에 남는다", async () => {
  await open();
  await userEvent.click(screen.getByRole("button", { name: /철수 님 관리/ }));
  expect(screen.getByRole("radio", { name: /뷰어/ })).toBeChecked();
  await userEvent.click(screen.getByRole("radio", { name: /편집자/ }));
  refuse(500, "INTERNAL_ERROR");
  await press("바꾸기");
  expect(await screen.findByRole("alert")).toHaveTextContent("권한을 바꾸지 못했어요");
  accept({ id: 2, version: 6 });
  await press("바꾸기");
  expect(calls().at(-1)).toBe("PATCH /api/rooms/7/members/2");
  expect(sentBody()).toEqual({ role: "EDITOR" });
  expect(await screen.findByRole("dialog", { name: "초대하기" })).toBeInTheDocument();
  expect(roles()).toEqual(["방장", "편집자", "요청"]);
});

test("고른 권한이 그대로면 저장하지 않고 닫는다", async () => {
  await open();
  await userEvent.click(screen.getByRole("button", { name: /철수 님 관리/ }));
  await press("바꾸기");
  expect(screen.getByRole("dialog", { name: "초대하기" })).toBeInTheDocument();
  expect(calls()).toHaveLength(1);
});

test("모두 함께 고치기는 뷰어를 차례로 바꾸고, 기다리던 요청도 끝낸다 (T-62)", async () => {
  await open();
  accept({ id: 2, version: 6 });
  accept({ id: 3, version: 7 });
  await press("모두 함께 고치기");
  expect(calls().slice(1)).toEqual(["PATCH /api/rooms/7/members/2", "PATCH /api/rooms/7/members/3"]);
  expect(await screen.findByText("모두 함께 고칠 수 있어요")).toBeInTheDocument();
  expect(roles()).toEqual(["방장", "편집자", "편집자"]);
  expect(has("모두 함께 고치기")).toBe(false);
});

test("일부만 바뀌면 바뀐 사람은 그대로 두고, 다시 누르면 남은 뷰어만 바꾼다", async () => {
  await open({ editRequests: [] });
  refuse(500, "INTERNAL_ERROR");
  accept({ id: 3, version: 6 });
  await press("모두 함께 고치기");
  expect(await screen.findByRole("alert")).toHaveTextContent("아직 뷰어인 사람이 있어요");
  expect(roles()).toEqual(["방장", "뷰어", "편집자"]);
  accept({ id: 2, version: 7 });
  await press("모두 함께 고치기");
  expect(calls().slice(3)).toEqual(["PATCH /api/rooms/7/members/2"]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("방장이 아니거나 뷰어가 없으면 모두 함께 고치기가 없다", async () => {
  const { unmount } = await open({ myMemberId: 2, editRequests: [] });
  expect(has("모두 함께 고치기")).toBe(false);
  unmount();
  await open({ now: members.slice(0, 1), editRequests: [] });
  expect(has("모두 함께 고치기")).toBe(false);
});

test("링크가 만료됐어도 온 요청에 답할 수 있다", async () => {
  accept({ code: null, expired: true, linkRole: "VIEWER" });
  render(dialog());
  await screen.findByRole("button", { name: "민수 님의 요청 허용" });
  accept({ id: 5, version: 6 });
  await press("민수 님의 요청 허용");
  expect(has("민수 님의 요청 허용")).toBe(false);
  expect(has("새 링크 만들기")).toBe(true);
});
