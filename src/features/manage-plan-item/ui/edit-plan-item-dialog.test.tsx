import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { PlanItem } from "@/entities/plan-item";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { EditPlanItemDialog } from "./edit-plan-item-dialog";

const on = { onStatus: vi.fn(), onChanged: vi.fn(), onRemove: vi.fn(), onClose: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  server.mockReset();
  Object.values(on).forEach((each) => each.mockReset());
  vi.stubGlobal("fetch", server);
});
afterEach(() => {
  vi.useRealTimers();
});

const item: PlanItem = { id: 41, placeId: 3, dayNumber: 1, position: 0, startTime: null, memo: null, createdByNickname: "영희" };
const saved = (version = 2) => accept({ id: 41, version, skippedFields: [] });

type Changed = { version?: number; gone?: boolean } & Partial<PlanItem>;
const dialog = ({ version = 1, gone = false, ...changed }: Changed = {}) => (
  <EditPlanItemDialog roomId={7} version={version} item={{ ...item, ...changed }} name="감천문화마을" when="1일차 · 1월 22일 금" gone={gone} {...on} />
);

const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const press = (name: string) => user.click(screen.getByRole("button", { name }));
const memo = () => screen.getByRole("textbox", { name: "메모" });
const type = (value: string) => fireEvent.change(memo(), { target: { value } });
const pause = () => act(() => vi.advanceTimersByTimeAsync(500));
const time = () => screen.getByRole("button", { name: /^시작 시각/ });

test("저장 버튼 없이 0.5초 멈추면 고친 칸만 저장한다", async () => {
  render(dialog());
  expect(screen.getByText("적는 대로 저장돼요.")).toBeInTheDocument();
  type("편한 ");
  await act(() => vi.advanceTimersByTimeAsync(400));
  type("편한 신발");
  await act(() => vi.advanceTimersByTimeAsync(400));
  expect(calls()).toEqual([]);
  expect(screen.getByText("저장하는 중")).toBeInTheDocument();
  saved();
  await pause();
  expect(calls()).toEqual(["PATCH /api/rooms/7/plan-items/41"]);
  expect(sentBody()).toEqual({ memo: "편한 신발" });
  expect(screen.getByText("저장됨")).toBeInTheDocument();
  expect(screen.getByText("5 / 500")).toBeInTheDocument();
  expect(on.onChanged).toHaveBeenCalledOnce();
  expect(on.onStatus).toHaveBeenLastCalledWith("saved");
});

test("메모 칸을 벗어나면 기다리지 않고 저장한다. 다 지우면 null을 보낸다", async () => {
  render(dialog({ memo: "편한 신발" }));
  saved();
  await user.clear(memo());
  await user.tab();
  await waitFor(() => expect(sentBody()).toEqual({ memo: null }));
});

test("오전/오후와 시를 고르면 저장하고, 분을 고르지 않으면 00분이다", async () => {
  render(dialog());
  expect(time()).toHaveTextContent("시각 고르기");
  await user.click(time());
  await user.click(screen.getByRole("radio", { name: "1시" }));
  await pause();
  expect(calls()).toEqual([]);
  saved();
  await user.click(screen.getByRole("radio", { name: "오후" }));
  await pause();
  expect(sentBody()).toEqual({ startTime: "13:00" });
  expect(time()).toHaveTextContent("오후 1:00");
  saved(3);
  await user.click(screen.getByRole("radio", { name: "25분" }));
  await pause();
  expect(sentBody()).toEqual({ startTime: "13:25" });
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(time()).toHaveFocus();
  expect(on.onClose).not.toHaveBeenCalled();
});

test("✕를 누르면 시각을 지운다", async () => {
  render(dialog({ startTime: "13:00" }));
  saved();
  await press("시각 지우기");
  expect(time()).toHaveTextContent("시각 고르기");
  await pause();
  expect(sentBody()).toEqual({ startTime: null });
});

test("시각 상자가 열려 있어도 ✕에서 Enter를 누르면 시각을 지운다", async () => {
  render(dialog({ startTime: "13:00" }));
  await user.click(time());
  saved();
  act(() => screen.getByRole("button", { name: "시각 지우기" }).focus());
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(time()).toHaveTextContent("시각 고르기");
  await pause();
  expect(sentBody()).toEqual({ startTime: null });
});

test("시각을 고르고 Enter를 누르거나 시각 칸에서 Enter를 누르면 상자만 닫는다", async () => {
  render(dialog({ startTime: "13:00" }));
  await user.click(time());
  expect(screen.getByRole("radio", { name: "오후" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(time()).toHaveFocus();
  await user.click(time());
  act(() => time().focus());
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(time()).toHaveTextContent("오후 1:00");
  expect(on.onClose).not.toHaveBeenCalled();
});

test("t41 500자는 저장하고, 501자는 저장하지 않고 줄일 글자 수를 알린다", async () => {
  render(dialog());
  saved();
  type("가".repeat(500));
  await pause();
  expect(calls()).toHaveLength(1);
  type("가".repeat(499) + "😀가");
  await pause();
  expect(calls()).toHaveLength(1);
  expect(memo()).toHaveAccessibleDescription("500자까지 적을 수 있어요. 1자만 줄여 주세요.");
  expect(memo()).toHaveValue("가".repeat(499) + "😀가");
  expect(on.onStatus).toHaveBeenLastCalledWith("failed");
  await press("다 했어요");
  expect(screen.getByRole("dialog", { name: "아직 저장하지 못한 것이 있어요" })).toBeInTheDocument();
  await press("계속 적기");
  expect(memo()).toHaveValue("가".repeat(499) + "😀가");
  expect(memo()).toHaveFocus();
  expect((memo() as HTMLTextAreaElement).selectionStart).toBe(memo().textContent.length);
});

test("메모가 길어서 저장하지 못해도 시각은 저장한다", async () => {
  render(dialog({ startTime: "13:00" }));
  type("가".repeat(501));
  saved();
  await press("시각 지우기");
  await pause();
  expect(sentBody()).toEqual({ startTime: null });
});

test("저장하지 못하면 적은 글을 그대로 두고, 다시 저장하기를 누르면 저장한다", async () => {
  render(dialog());
  refuse(500, "INTERNAL_ERROR");
  type("편한 신발");
  await pause();
  expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했어요");
  expect(memo()).toHaveValue("편한 신발");
  saved();
  await press("다시 저장하기");
  expect(await screen.findByText("저장됨")).toBeInTheDocument();
  expect(sentBody()).toEqual({ memo: "편한 신발" });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("저장하지 못한 채 닫으려 하면 묻고, 닫기를 눌러야 버리고 닫는다", async () => {
  const { unmount } = render(dialog());
  refuse(500, "INTERNAL_ERROR");
  type("편한 신발");
  await pause();
  await press("닫기");
  expect(on.onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toHaveAccessibleName("아직 저장하지 못한 것이 있어요");
  await user.click(screen.getAllByRole("button", { name: "닫기" })[0]); // ✕는 돌아가기만 한다
  expect(screen.getByRole("dialog")).toHaveAccessibleName("감천문화마을");
  await press("닫기");
  await user.click(screen.getAllByRole("button", { name: "닫기" })[1]);
  expect(on.onClose).toHaveBeenCalledOnce();
  server.mockClear();
  unmount();
  await pause();
  expect(calls()).toEqual([]);
});

test("적자마자 닫으면 저장을 마치고 닫는다", async () => {
  render(dialog());
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  type("편한 신발");
  await press("다 했어요");
  expect(sentBody()).toEqual({ memo: "편한 신발" });
  expect(on.onClose).not.toHaveBeenCalled();
  await act(async () => resolve(Response.json({ success: true, data: { id: 41, version: 2, skippedFields: [] }, error: null })));
  expect(on.onClose).toHaveBeenCalledOnce();
});

test("저장하지 못한 것이 있을 때만 브라우저 창을 닫기 전에 알린다", async () => {
  render(dialog());
  const leave = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(leave()).toBe(false);
  type("편한 신발");
  expect(leave()).toBe(true);
  saved();
  await pause();
  expect(leave()).toBe(false);
});

test("갑자기 화면을 떠나도 적던 것을 저장한다", async () => {
  const { unmount } = render(dialog());
  saved();
  type("편한 신발");
  unmount();
  await waitFor(() => expect(sentBody()).toEqual({ memo: "편한 신발" }));
});

test("입력 중인 칸은 다른 사람이 고쳐도 그대로 두고, 다른 칸은 바로 보여 준다", async () => {
  const { rerender } = render(dialog({ memo: "편한 신발" }));
  await user.click(memo());
  rerender(dialog({ version: 2, memo: "철수의 메모", startTime: "09:30" }));
  expect(memo()).toHaveValue("편한 신발");
  expect(time()).toHaveTextContent("오전 9:30");
  await user.tab(); // 고치지 않고 나가면 새 내용을 보여 준다
  expect(memo()).toHaveValue("철수의 메모");
  expect(calls()).toEqual([]);
});

test("저장한 글은 회의실 상태에 들어올 때까지 옛 글로 돌아가지 않는다", async () => {
  const { rerender } = render(dialog({ memo: "옛 글" }));
  saved(5);
  await user.clear(memo());
  await user.type(memo(), "새 글");
  await user.tab();
  await screen.findByText("저장됨");
  rerender(dialog({ version: 4, memo: "옛 글" }));
  expect(memo()).toHaveValue("새 글");
  rerender(dialog({ version: 6, memo: "철수의 메모" }));
  expect(memo()).toHaveValue("철수의 메모");
});

test("고치던 것을 다른 사람이 빼면 알리고, 적던 메모를 복사하게 한다", async () => {
  const { rerender } = render(dialog());
  type("편한 신발");
  rerender(dialog({ gone: true }));
  expect(screen.getByRole("dialog", { name: "다른 사람이 이 장소를 먼저 뺐어요" })).toHaveTextContent("감천문화마을 메모편한 신발");
  await pause();
  expect(calls()).toEqual([]);
  expect(on.onStatus).toHaveBeenLastCalledWith("saved");
  await press("메모 복사하기");
  expect(await navigator.clipboard.readText()).toBe("편한 신발");
  expect(screen.getByRole("button", { name: "복사했어요" })).toBeInTheDocument();
  // 되돌려도 적는 창으로 돌아가지 않는다. 멈춘 저장이 「저장됨」으로 보이면 적은 메모를 잃는다
  rerender(dialog({ version: 3 }));
  expect(screen.getByRole("dialog", { name: "다른 사람이 이 장소를 먼저 뺐어요" })).toBeInTheDocument();
});

test("이미 저장한 메모도 저장하지 못했다고 하지 않고 복사하게 한다", async () => {
  const { rerender } = render(dialog());
  saved();
  type("편한 신발");
  await pause();
  rerender(dialog({ version: 2, memo: "편한 신발", gone: true }));
  expect(screen.getByRole("dialog")).toHaveTextContent("적은 메모도 함께 사라졌어요");
  expect(screen.getByRole("dialog")).toHaveTextContent("감천문화마을 메모편한 신발");
});

test("메모를 적지 않았으면 뺐다고만 알린다", () => {
  const { rerender } = render(dialog({ memo: "원래 있던 메모" }));
  rerender(dialog({ memo: "원래 있던 메모", gone: true }));
  expect(screen.getByRole("dialog")).not.toHaveTextContent("원래 있던 메모");
  expect(screen.queryByRole("button", { name: "메모 복사하기" })).not.toBeInTheDocument();
});
