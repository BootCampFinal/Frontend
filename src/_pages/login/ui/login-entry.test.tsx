import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { answer, server, younghee } from "@/shared/lib/fake-server";
import { LoginEntry } from "./login-entry";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const KEY = "mijeong:return-to";

beforeEach(() => {
  sessionStorage.clear();
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

test("카카오에서 로그인하고 돌아오면 떠나기 전의 초대로 가고, 적어 둔 주소는 지운다", async () => {
  sessionStorage.setItem(KEY, `${Date.now()} /i/Xk3v9Qp2`);
  answer({ "GET /api/me": younghee });
  render(<LoginEntry />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/i/Xk3v9Qp2"));
  expect(sessionStorage.getItem(KEY)).toBeNull();
});

test("취소하고 돌아오면 이유가 보이고, 회원가입으로 가도 초대를 잃지 않는다", async () => {
  sessionStorage.setItem(KEY, `${Date.now()} /i/Xk3v9Qp2`);
  answer({ "GET /api/me": "AUTH_REQUIRED" });
  render(<LoginEntry error="LOGIN_FAILED" />);
  expect(await screen.findByText("로그인을 마치지 못했어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup?next=%2Fi%2FXk3v9Qp2");
  expect(router.replace).not.toHaveBeenCalled();
});

test("주소에 돌아갈 곳이 있으면 적어 둔 것보다 먼저 쓴다", async () => {
  sessionStorage.setItem(KEY, `${Date.now()} /i/Xk3v9Qp2`);
  answer({ "GET /api/me": younghee });
  render(<LoginEntry next="/rooms/3" />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/3"));
});
