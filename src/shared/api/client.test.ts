import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { onAuthRequired, request } from "./client";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  document.cookie = "XSRF-TOKEN=a%3Db";
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  document.cookie = "XSRF-TOKEN=; max-age=0";
});

const reply = (status: number, body: unknown) => fetchMock.mockResolvedValue(Response.json(body, { status }));
const failure = (code: string, fieldErrors: unknown[] = []) => ({
  success: false,
  data: null,
  error: { code, message: "안내", fieldErrors, details: null },
});
const sent = () => fetchMock.mock.calls[0][1];

test("성공하면 data만 돌려준다", async () => {
  reply(200, { success: true, data: { id: 1 }, error: null });
  await expect(request("GET", "/api/me")).resolves.toEqual({ id: 1 });
});

test("data가 null인 성공도 성공이다", async () => {
  reply(200, { success: true, data: null, error: null });
  await expect(request("POST", "/api/auth/logout")).resolves.toBeNull();
});

test("입력 오류는 어느 칸이 틀렸는지 알려 준다", async () => {
  const fieldErrors = [{ field: "nickname", reason: "2자에서 10자까지 적어 주세요." }];
  reply(400, failure("INVALID_INPUT", fieldErrors));
  await expect(request("PATCH", "/api/me", { nickname: "영" })).rejects.toMatchObject({
    status: 400,
    code: "INVALID_INPUT",
    fieldErrors,
  });
});

test("로그인이 풀리면 AUTH_REQUIRED로 구분된다", async () => {
  reply(401, failure("AUTH_REQUIRED"));
  await expect(request("GET", "/api/me")).rejects.toMatchObject({ status: 401, code: "AUTH_REQUIRED" });
});

test("로그인이 풀렸을 때만 듣는 쪽에 알리고, 그만 들으면 알리지 않는다", async () => {
  const listener = vi.fn();
  const stop = onAuthRequired(listener);
  reply(401, failure("LOGIN_FAILED"));
  await expect(request("POST", "/api/auth/login")).rejects.toThrow();
  expect(listener).not.toHaveBeenCalled();
  reply(401, failure("AUTH_REQUIRED"));
  await expect(request("GET", "/api/me")).rejects.toThrow();
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
  reply(401, failure("AUTH_REQUIRED"));
  await expect(request("GET", "/api/me")).rejects.toThrow();
  expect(listener).toHaveBeenCalledTimes(1);
});

test("연결이 안 되거나 JSON이 아닌 응답은 NETWORK_ERROR다", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(request("GET", "/api/me")).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  fetchMock.mockResolvedValueOnce(new Response("Internal Server Error", { status: 500 }));
  await expect(request("GET", "/api/me")).rejects.toMatchObject({ status: 500, code: "NETWORK_ERROR" });
});

test("내용을 바꾸는 요청에만 CSRF 헤더를 붙인다", async () => {
  reply(200, { success: true, data: null, error: null });
  await request("POST", "/api/rooms", { name: "제주" });
  expect(sent()).toMatchObject({
    method: "POST",
    headers: { "X-XSRF-TOKEN": "a=b", "Content-Type": "application/json" },
    body: '{"name":"제주"}',
  });

  fetchMock.mockClear();
  reply(200, { success: true, data: null, error: null });
  await request("GET", "/api/rooms");
  expect(sent()?.headers).toEqual({});
});

test("CSRF 쿠키보다 먼저 보내 거절되면, 받은 쿠키로 한 번만 다시 보낸다", async () => {
  document.cookie = "XSRF-TOKEN=; max-age=0";
  fetchMock.mockImplementationOnce(async () => {
    document.cookie = "XSRF-TOKEN=new";
    return Response.json(failure("FORBIDDEN"), { status: 403 });
  });
  reply(200, { success: true, data: { id: 1 }, error: null });
  await expect(request("POST", "/api/auth/login", { email: "a@b.co" })).resolves.toEqual({ id: 1 });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.lastCall?.[1]).toMatchObject({ headers: { "X-XSRF-TOKEN": "new" }, body: '{"email":"a@b.co"}' });
});

test("쿠키를 보냈는데도 거절되면 다시 보내지 않는다", async () => {
  reply(403, failure("FORBIDDEN"));
  await expect(request("POST", "/api/rooms", {})).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(fetchMock).toHaveBeenCalledOnce();
});
