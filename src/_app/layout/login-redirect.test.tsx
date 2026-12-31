import { render, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { request } from "@/shared/api";
import { refuse, server } from "@/shared/lib/fake-server";
import { LoginRedirect } from "./login-redirect";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const askLoggedOut = async (address: string) => {
  window.history.replaceState(null, "", address);
  render(<LoginRedirect />);
  refuse(401, "AUTH_REQUIRED");
  await expect(request("GET", "/api/me")).rejects.toThrow();
};

test("로그인하지 않고 열면 보던 주소를 들고 로그인 화면으로 간다", async () => {
  await askLoggedOut("/rooms/3?day=2");
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/login?next=%2Frooms%2F3%3Fday%3D2"));
});

test.each(["/", "/login?next=%2Frooms%2F3", "/signup", "/i/Xk3v9Qp2"])("로그인하지 않아도 보는 화면에서는 로그인 화면으로 보내지 않는다: %s", async (address) => {
  await askLoggedOut(address);
  expect(router.replace).not.toHaveBeenCalled();
});
