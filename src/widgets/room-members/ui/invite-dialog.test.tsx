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
const onClose = vi.fn();
const onChanged = vi.fn();
const open = (myMemberId = 1) => render(<InviteDialog roomId={7} {...{ members, myMemberId, onlineMemberIds: [1], onClose, onChanged }} />);
const link = () => screen.findByRole<HTMLInputElement>("textbox", { name: "초대 링크" });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  server.mockReset();
  onClose.mockReset();
  onChanged.mockReset();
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
  expect(screen.getByRole("status")).toHaveTextContent("초대 링크를 복사했어요.");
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

test("만료되면 방장에게는 부탁하라고 하지 않는다", async () => {
  accept(expired);
  open(1);
  expect(await screen.findByRole("alert")).toHaveTextContent("초대 링크가 만료됐어요");
  expect(screen.getByRole("alert")).not.toHaveTextContent("부탁");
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
