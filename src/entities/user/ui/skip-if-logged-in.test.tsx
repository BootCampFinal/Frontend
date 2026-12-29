import { render, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, refuse, server, younghee } from "@/shared/lib/fake-server";
import { SkipIfLoggedIn } from "./skip-if-logged-in";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

test("이미 로그인했으면 로그인 화면을 건너뛴다", async () => {
  accept(younghee);
  render(<SkipIfLoggedIn next="/rooms/3" />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/3"));
});

test("로그인하지 않았으면 화면을 그대로 쓴다", async () => {
  refuse(401, "AUTH_REQUIRED");
  render(<SkipIfLoggedIn next="/rooms/3" />);
  await waitFor(() => expect(server).toHaveBeenCalled());
  expect(router.replace).not.toHaveBeenCalled();
});
