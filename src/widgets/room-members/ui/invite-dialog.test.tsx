import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { InviteDialog } from "./invite-dialog";

const members = [
  { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
  { id: 2, nickname: "🏝섬", role: "EDITOR", status: "ACTIVE" },
  { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
];
const usable = { code: "Xk3v9Qp2", expired: false, linkRole: "VIEWER" };
const expired = { code: null, expired: true, linkRole: "VIEWER" };
const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const onClose = vi.fn();
const onChanged = vi.fn();
const dialog = (myMemberId = 1, version = 5, now = members) => (
  <InviteDialog roomId={7} editRequests={[]} {...{ version, members: now, myMemberId, onlineMemberIds: [1, 2], onClose, onChanged }} />
);
const open = (myMemberId = 1) => render(dialog(myMemberId));
const link = () => screen.findByRole<HTMLInputElement>("textbox", { name: "초대 링크" });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  server.mockReset();
  onClose.mockReset();
  onChanged.mockReset();
  router.replace.mockReset();
  vi.stubGlobal("fetch", server);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("링크를 복사하면 알려 주고, 조금 뒤 다시 복사할 수 있다", async () => {
  accept(usable);
  open();
  expect(await link()).toHaveValue("localhost:3000/i/Xk3v9Qp2");
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(button("링크 복사하기"));
  expect(await navigator.clipboard.readText()).toBe("http://localhost:3000/i/Xk3v9Qp2");
  expect(button("복사했어요")).toBeInTheDocument();
  expect(screen.getByText("초대 링크를 복사했어요.")).toHaveRole("status");
  act(() => void vi.advanceTimersByTime(2000));
  expect(button("링크 복사하기")).toBeInTheDocument();
});

test("브라우저가 복사를 막으면 주소를 골라 두고 직접 복사하게 한다", async () => {
  accept(usable);
  open();
  const input = await link();
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("막힘"));
  await user.click(button("링크 복사하기"));
  expect(await screen.findByText(/직접 복사해 주세요/)).toBeInTheDocument();
  expect(input).toHaveValue("http://localhost:3000/i/Xk3v9Qp2");
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, input.value.length]);
});

test("일행의 닉네임과 권한, 내가 누구인지, 지금 보고 있는지 보인다", async () => {
  accept(usable);
  open(2);
  await link();
  expect(screen.getByRole("heading", { name: "일행 3명" })).toBeInTheDocument();
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "영영희지금 보는 중방장",
    "🏝🏝섬나지금 보는 중편집자",
    "민민수뷰어",
  ]);
});

test.each([2, 3])("방장이 아니면 링크 권한을 바꿀 수 없다: 일행 %i", async (myMemberId) => {
  accept(usable);
  open(myMemberId);
  await link();
  expect(screen.queryByRole("group", { name: "링크로 들어온 사람은" })).not.toBeInTheDocument();
});

test("방장은 링크 권한을 바꾸고, 바꾸면 회의실 상태를 다시 받는다", async () => {
  accept(usable);
  open();
  await link();
  expect(button("보기만")).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(button("보기만"));
  expect(calls()).toEqual(["GET /api/rooms/7/invite"]);

  accept({ id: 7, version: 2 });
  await userEvent.click(button("함께 고치기"));
  expect(calls().at(-1)).toBe("PATCH /api/rooms/7/link-role");
  expect(sentBody()).toEqual({ role: "EDITOR" });
  expect(button("함께 고치기")).toHaveAttribute("aria-pressed", "true");
  expect(onChanged).toHaveBeenCalledOnce();
});

test("링크 권한을 바꾸지 못하면 알리고 원래대로 돌린다", async () => {
  accept(usable);
  open();
  await link();
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(button("함께 고치기"));
  expect(await screen.findByRole("alert")).toHaveTextContent("권한을 바꾸지 못했어요");
  expect(button("보기만")).toHaveAttribute("aria-pressed", "true");
  expect(onChanged).not.toHaveBeenCalled();
});

test("만료되면 방장이 아닌 사람에게 방장에게 부탁하라고 알린다", async () => {
  accept(expired);
  open(3);
  expect(await screen.findByRole("alert")).toHaveTextContent("영희 님에게 부탁해 주세요.");
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  await userEvent.click(button("알겠어요"));
  expect(onClose).toHaveBeenCalledOnce();
});

test("만료되면 방장은 새 링크를 만든다", async () => {
  accept(expired);
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("초대 링크가 만료됐어요");
  expect(screen.getByRole("alert")).not.toHaveTextContent("부탁");
  accept({ ...usable, code: "New1" });
  await userEvent.click(button("새 링크 만들기"));
  expect(await link()).toHaveValue("localhost:3000/i/New1");
  expect(calls().at(-1)).toBe("POST /api/rooms/7/invite");
});

test("쓸 수 있는 링크가 있으면 새 링크 만들기가 보이지 않는다", async () => {
  accept(usable);
  open();
  await link();
  expect(screen.queryByRole("button", { name: "새 링크 만들기" })).not.toBeInTheDocument();
});

test("다른 창에서 이미 새 링크를 만들었으면 그 링크를 보여 준다", async () => {
  accept(expired);
  open();
  await screen.findByRole("alert");
  refuse(409, "CONFLICT");
  accept({ ...usable, code: "Other" });
  await userEvent.click(button("새 링크 만들기"));
  expect(await link()).toHaveValue("localhost:3000/i/Other");
});

test("새 링크를 만들지 못하면 한 번 더 해 보고, 또 실패하면 다시 만들 수 있다", async () => {
  accept(expired);
  open();
  await screen.findByRole("alert");
  refuse(500, "INTERNAL_ERROR");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(button("새 링크 만들기"));
  expect(await screen.findByText("초대 링크를 만들지 못했어요")).toBeInTheDocument();
  accept(usable);
  await userEvent.click(button("다시 만들기"));
  expect(await link()).toBeInTheDocument();
});

const manage = (name: string) => userEvent.click(screen.getByRole("button", { name: new RegExp(`^${name} 님 관리`) }));

async function askToRemove(name: string) {
  await manage(name);
  await userEvent.click(button("회의실에서 내보내기"));
  expect(screen.getByRole("dialog", { name: `${name} 님을 내보낼까요?` })).toHaveTextContent("초대 링크도 새로 바뀌어요");
}

test("방장은 자신을 뺀 일행만 관리하고, 방장이 아니면 아무도 관리하지 못한다", async () => {
  accept(usable);
  const { unmount } = open();
  await link();
  expect(screen.getAllByRole("button", { name: /님 관리/ }).map(({ textContent }) => textContent)).toEqual([
    "🏝섬 님 관리, 편집자",
    "민수 님 관리, 뷰어",
  ]);
  unmount();
  accept(usable);
  open(2);
  await link();
  expect(screen.queryByRole("button", { name: /님 관리/ })).not.toBeInTheDocument();
});

test("내보내면 목록에서 바로 빠지고 새 링크가 보인다 (T-20)", async () => {
  accept(usable);
  const { rerender } = open();
  await link();
  await askToRemove("민수");
  expect(calls()).toHaveLength(1);

  accept({ id: 3, version: 6 });
  let arrive = (_: Response) => {};
  server.mockReturnValueOnce(new Promise((resolve) => (arrive = resolve)));
  await userEvent.click(button("내보내기"));
  expect(calls().slice(1)).toEqual(["DELETE /api/rooms/7/members/3", "GET /api/rooms/7/invite"]);
  expect(onChanged).toHaveBeenCalledOnce();
  expect(screen.getByRole("heading", { name: "일행 2명" })).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument(); // 옛 링크를 복사할 수 없다

  await act(async () => arrive(Response.json({ success: true, data: { ...usable, code: "New1" }, error: null })));
  expect(await link()).toHaveValue("localhost:3000/i/New1");
  rerender(dialog(1, 6, members.slice(0, 2)));
  expect(calls()).toHaveLength(3);
});

test("내보내지 못하면 알리고, 그대로 있기를 누르면 일행 창으로 돌아간다", async () => {
  accept(usable);
  open();
  await link();
  await askToRemove("민수");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(button("내보내기"));
  expect(await screen.findByRole("alert")).toHaveTextContent("내보내지 못했어요");
  expect(onChanged).not.toHaveBeenCalled();
  await userEvent.click(button("그대로 있기"));
  expect(screen.getByRole("dialog", { name: "민수 님" })).toBeInTheDocument();
  await userEvent.click(button("닫기"));
  expect(screen.getByRole("heading", { name: "일행 3명" })).toBeInTheDocument();
});

test("내보내려는 사람이 먼저 나갔으면 내보낸 것으로 본다", async () => {
  accept(usable);
  open();
  await link();
  await askToRemove("민수");
  refuse(404, "NOT_FOUND");
  accept(usable);
  await userEvent.click(button("내보내기"));
  expect(await screen.findByRole("heading", { name: "일행 2명" })).toBeInTheDocument();
  expect(onChanged).toHaveBeenCalledOnce();
  expect(await link()).toBeInTheDocument();
});

test("창을 열어 둔 사이 누가 빠지면 링크를 다시 받고, 누가 들어오면 그대로 둔다", async () => {
  accept(usable);
  const { rerender } = open(2);
  await link();
  rerender(dialog(2, 6, [...members, { id: 4, nickname: "지우", role: "VIEWER", status: "ACTIVE" }]));
  expect(calls()).toHaveLength(1);
  accept({ ...usable, code: "New1" });
  rerender(dialog(2, 7));
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(await link()).toHaveValue("localhost:3000/i/New1");
});

test("고른 링크 권한은 일행 창에 다녀와도 그대로다", async () => {
  accept(usable);
  open();
  await link();
  accept({ id: 7, version: 6 });
  await userEvent.click(button("함께 고치기"));
  await manage("민수");
  await userEvent.click(button("닫기"));
  expect(button("함께 고치기")).toHaveAttribute("aria-pressed", "true");
});

test("링크를 받지 못하면 한 번 더 해 보고, 또 실패하면 다시 불러올 수 있다", async () => {
  refuse(500, "INTERNAL_ERROR");
  accept(usable);
  const { unmount } = open();
  expect(await link()).toBeInTheDocument();
  expect(calls()).toHaveLength(2);
  unmount();

  refuse(500, "INTERNAL_ERROR");
  refuse(500, "INTERNAL_ERROR");
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("초대 링크를 불러오지 못했어요");
  accept(usable);
  await userEvent.click(button("다시 불러오기"));
  expect(await link()).toBeInTheDocument();
});

test("링크 권한 저장이 내보내기보다 늦게 끝나도 옛 링크로 돌아가지 않는다", async () => {
  accept(usable);
  open();
  await link();
  let saved = (_: Response) => {};
  server.mockReturnValueOnce(new Promise((resolve) => (saved = resolve)));
  await userEvent.click(button("함께 고치기"));
  await askToRemove("민수");
  accept({ id: 3, version: 6 });
  accept({ ...usable, code: "New1" });
  await userEvent.click(button("내보내기"));
  expect(await link()).toHaveValue("localhost:3000/i/New1");
  await act(async () => saved(Response.json({ success: true, data: { id: 7, version: 7 }, error: null })));
  expect(await link()).toHaveValue("localhost:3000/i/New1");
});

test("편집자와 뷰어는 한 번 더 확인하고 나가서 회의실 목록으로 간다", async () => {
  accept(usable);
  open(2);
  await link();
  await userEvent.click(button("나가기"));
  expect(screen.getByRole("dialog", { name: "이 회의실에서 나갈까요?" })).toHaveTextContent("초대 링크가 필요해요");
  await userEvent.click(button("그대로 있기"));
  expect(calls()).toHaveLength(1);

  await userEvent.click(button("나가기"));
  accept(null);
  await userEvent.click(button("나가기"));
  expect(calls().at(-1)).toBe("DELETE /api/rooms/7/members/me");
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});

test("나가지 못하면 알리고 다시 누를 수 있다. 그사이 내보내졌으면 나간 것으로 본다", async () => {
  accept(usable);
  open(3);
  await link();
  await userEvent.click(button("나가기"));
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(button("나가기"));
  expect(await screen.findByRole("alert")).toHaveTextContent("나가지 못했어요");
  expect(router.replace).not.toHaveBeenCalled();
  refuse(404, "NOT_FOUND");
  await userEvent.click(button("나가기"));
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});

test("방장이 나가기를 누르면 나갈 수 없다고 알린다 (T-27)", async () => {
  accept(usable);
  open();
  await link();
  await userEvent.click(button("나가기"));
  expect(screen.getByRole("alert")).toHaveTextContent("방장은 나갈 수 없습니다회의실 삭제만 할 수 있습니다.");
  expect(calls()).toHaveLength(1);
});

test("링크가 만료됐거나 불러오지 못해도 일행은 나갈 수 있다", async () => {
  accept(expired);
  const { unmount } = open(3);
  await screen.findByRole("alert");
  await userEvent.click(button("나가기"));
  expect(screen.getByRole("dialog", { name: "이 회의실에서 나갈까요?" })).toBeInTheDocument();
  unmount();
  refuse(500, "INTERNAL_ERROR");
  refuse(500, "INTERNAL_ERROR");
  open(3);
  await screen.findByRole("alert");
  expect(button("나가기")).toBeInTheDocument();
});
