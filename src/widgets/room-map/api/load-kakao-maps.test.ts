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
  vi.useRealTimers();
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

test("10초가 지나도 답이 없으면 실패로 보고, 받다 만 것을 지운 뒤 새로 받는다", async () => {
  await import("./load-kakao-maps");
  vi.useFakeTimers();
  const first = load();
  const failed = expect(first).rejects.toThrow("불러오지 못했습니다");
  await vi.advanceTimersByTimeAsync(0);
  // 안쪽 파일이 막히면 카카오는 부르지도 알리지도 않는다
  const stuck = { maps: { load: () => {} } };
  Object.assign(window, { kakao: stuck, daum: stuck });
  script()!.dispatchEvent(new Event("load"));
  await vi.advanceTimersByTimeAsync(9_999);
  expect(script()).not.toBeNull();
  await vi.advanceTimersByTimeAsync(1);
  await failed;
  expect(script()).toBeNull();
  expect(window.kakao).toBeUndefined();
  expect(window.daum).toBeUndefined();

  const second = load();
  await vi.advanceTimersByTimeAsync(0);
  const maps = { load: (ready: () => void) => ready() };
  Object.assign(window, { kakao: { maps } });
  script()!.dispatchEvent(new Event("load"));
  expect(await second).toBe(maps);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(window.kakao).toBeDefined(); // 다 받은 뒤에는 지우지 않는다
  delete window.kakao;
});

test("실패로 본 요청이 뒤늦게 끝나도 새로 받은 지도를 지우지 않는다", async () => {
  await import("./load-kakao-maps");
  vi.useFakeTimers();
  const failed = expect(load()).rejects.toThrow("불러오지 못했습니다");
  await vi.advanceTimersByTimeAsync(0);
  const late = script()!; // 문서에서 빼도 요청은 이어진다
  await vi.advanceTimersByTimeAsync(10_000);
  await failed;

  const second = load();
  await vi.advanceTimersByTimeAsync(0);
  const maps = { load: (ready: () => void) => ready() };
  Object.assign(window, { kakao: { maps } });
  script()!.dispatchEvent(new Event("load"));
  await second;
  late.dispatchEvent(new Event("error"));
  expect(window.kakao).toEqual({ maps });
  delete window.kakao;
});

test("키가 없으면 어디를 볼지 알려 준다", async () => {
  vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_KEY", "");
  await expect(load()).rejects.toThrow("README");
});
