import { afterEach, beforeEach, expect, test, vi } from "vitest";

const script = () => document.querySelector<HTMLScriptElement>("script[src*='dapi.kakao.com']");
const load = async () => (await import("./load-kakao-maps")).loadKakaoMaps();

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_KEY", "test-key");
});
afterEach(() => {
  script()?.remove();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("여러 번 불러도 한 번만 받는다", async () => {
  const first = load();
  const second = load();
  await vi.waitFor(() => expect(script()).not.toBeNull());
  expect(script()!.src).toContain("appkey=test-key");
  const maps = { load: (ready: () => void) => ready() };
  vi.stubGlobal("kakao", { maps });
  script()!.dispatchEvent(new Event("load"));
  expect(await first).toBe(maps);
  expect(await second).toBe(maps);
  expect(document.querySelectorAll("script[src*='dapi.kakao.com']")).toHaveLength(1);
});

test("받지 못하면 다음에 다시 받는다", async () => {
  const first = load();
  await vi.waitFor(() => expect(script()).not.toBeNull());
  script()!.dispatchEvent(new Event("error"));
  await expect(first).rejects.toThrow("불러오지 못했습니다");
  expect(script()).toBeNull();
  load().catch(() => {});
  await vi.waitFor(() => expect(script()).not.toBeNull());
});

test("키가 없으면 어디를 볼지 알려 준다", async () => {
  vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_KEY", "");
  await expect(load()).rejects.toThrow("README");
});
