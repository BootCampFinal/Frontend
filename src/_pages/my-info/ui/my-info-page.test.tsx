import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, server, younghee } from "@/shared/lib/fake-server";
import { MyInfoPage } from "./my-info-page";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/me" }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const main = () => within(screen.getByRole("main"));
const asks = () => calls().filter((call) => call === "POST /api/auth/logout");
/** 내 정보를 열고 로그아웃할지 묻는 창까지 간다. */
async function ask() {
  accept(younghee);
  render(<MyInfoPage />);
  await main().findByText("영희");
  await press("로그아웃");
  return within(screen.getByRole("dialog", { name: "로그아웃할까요?" }));
}

test("닉네임과 이메일이 보이고 「내 회의실」은 목록으로 간다", async () => {
  accept(younghee);
  render(<MyInfoPage />);
  expect(main().getByRole("status")).toHaveTextContent("불러오는 중");
  expect(await main().findByText("영희")).toBeInTheDocument();
  expect(main().getByText("younghee@example.com")).toBeInTheDocument();
  expect(within(screen.getByRole("banner")).getByText("영희")).toBeInTheDocument();
  expect(main().getByRole("link", { name: "내 회의실" })).toHaveAttribute("href", "/rooms");
  expect(main().queryByRole("status")).not.toBeInTheDocument();
});

test("「닉네임 바꾸기」로 바꾸면 카드와 위쪽 메뉴의 닉네임이 함께 바뀐다", async () => {
  accept(younghee);
  render(<MyInfoPage />);
  await main().findByText("영희");
  await press("닉네임 바꾸기");
  const input = screen.getByRole("textbox", { name: "닉네임" });
  await userEvent.clear(input);
  await userEvent.type(input, "수지");
  accept({ ...younghee, nickname: "수지" });
  await press("바꾸기");
  expect(await main().findByText("수지")).toBeInTheDocument();
  expect(within(screen.getByRole("banner")).getByText("수지")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("닉네임을 ‘수지’로 바꿨어요");
  expect(calls()).toEqual(["GET /api/me", "PATCH /api/me"]);
});

test("이메일이 없는 계정은 닉네임만 보인다", async () => {
  accept({ ...younghee, email: null });
  render(<MyInfoPage />);
  expect(await main().findByText("영희")).toBeInTheDocument();
  expect(main().queryByText(/@|null/)).not.toBeInTheDocument();
});

test("불러오지 못하면 알리고 다시 불러올 수 있다. 그동안에도 로그아웃할 수 있다", async () => {
  refuse(500, "INTERNAL_ERROR");
  render(<MyInfoPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("내 정보를 불러오지 못했어요");
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeEnabled();
  accept(younghee);
  await press("다시 불러오기");
  expect(await main().findByText("영희")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("로그인이 풀려 있으면 오류 안내를 따로 띄우지 않는다", async () => {
  refuse(401, "AUTH_REQUIRED");
  render(<MyInfoPage />);
  await waitFor(() => expect(server).toHaveBeenCalled());
  await act(async () => {});
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test.each(["그대로 있기", "닫기"])("「%s」를 누르면 로그아웃 요청이 가지 않는다", async (name) => {
  await ask();
  await press(name);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(asks()).toHaveLength(0);
  expect(router.replace).not.toHaveBeenCalled();
});

test("「로그아웃」을 연달아 눌러도 요청은 한 번만 가고 로그인 화면으로 간다", async () => {
  const dialog = await ask();
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.dblClick(dialog.getByRole("button", { name: "로그아웃" }));
  expect(dialog.getByRole("button", { name: "로그아웃하는 중…" })).toBeDisabled();
  expect(router.replace).not.toHaveBeenCalled();
  await act(async () => resolve(Response.json({ success: true, data: null, error: null })));
  expect(asks()).toHaveLength(1);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/login");
});

test("로그아웃하지 못하면 알리고 다시 누를 수 있다", async () => {
  const dialog = await ask();
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(dialog.getByRole("button", { name: "로그아웃" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("로그아웃하지 못했어요");
  expect(router.replace).not.toHaveBeenCalled();
  accept(null);
  await userEvent.click(dialog.getByRole("button", { name: "로그아웃" }));
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/login");
});

test("로그인이 이미 풀렸으면 실패로 알리지 않고 로그인 화면으로 간다", async () => {
  const dialog = await ask();
  refuse(401, "AUTH_REQUIRED");
  await userEvent.click(dialog.getByRole("button", { name: "로그아웃" }));
  expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/login");
});
