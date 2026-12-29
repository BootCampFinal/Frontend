import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, server, younghee } from "@/shared/lib/fake-server";
import { AccountMenu } from "./account-menu";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const logOut = async () => userEvent.click(await screen.findByRole("button", { name: "로그아웃" }));

test("로그인이 풀려 있으면 오류 안내를 따로 띄우지 않는다", async () => {
  refuse(401, "AUTH_REQUIRED");
  render(<AccountMenu />);
  await waitFor(() => expect(server).toHaveBeenCalled());
  expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("로그아웃하면 로그인 화면으로 간다", async () => {
  accept(younghee);
  render(<AccountMenu />);
  expect(await screen.findByText("영희")).toBeInTheDocument();
  accept(null);
  await logOut();
  expect(calls()).toEqual(["GET /api/me", "POST /api/auth/logout"]);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/login");
});

test("로그아웃에 실패하면 알리고 다시 누를 수 있다", async () => {
  accept(younghee);
  render(<AccountMenu />);
  await screen.findByText("영희");
  refuse(500, "INTERNAL_ERROR");
  await logOut();
  expect(screen.getByRole("alert")).toHaveTextContent("로그아웃하지 못했어요.");
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeEnabled();
  expect(router.replace).not.toHaveBeenCalled();
});

test("내 정보를 불러오지 못하면 다시 시도할 수 있다", async () => {
  refuse(500, "INTERNAL_ERROR");
  render(<AccountMenu />);
  accept(younghee);
  await userEvent.click(await screen.findByRole("button", { name: "다시 시도" }));
  expect(await screen.findByText("영희")).toBeInTheDocument();
  expect(screen.getByRole("alert")).toBeEmptyDOMElement();
});
