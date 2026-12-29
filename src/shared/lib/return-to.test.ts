import { expect, test, vi } from "vitest";
import { entryPath, safeReturnTo } from "./return-to";

test.each(["/rooms/3", "/rooms/3?day=2#memo", "/invite/abc"])("우리 사이트 안의 주소는 그대로 쓴다: %s", (next) => {
  expect(safeReturnTo(next)).toBe(next);
});

test.each([
  undefined,
  "",
  ["/rooms/3", "/rooms/4"],
  "https://evil.example",
  "javascript:alert(1)",
  "//evil.example",
  "/\\evil.example",
  "/\t/evil.example",
  "/..//evil.example",
  "/.//evil.example",
  "//",
  "/login?next=/login",
  "/signup",
])("밖으로 나가거나 돌고 도는 주소는 회의실 목록으로 바꾼다: %j", (next) => {
  expect(safeReturnTo(next)).toBe("/rooms");
});

test("URL.parse가 없는 옛 브라우저(iOS 17 이하)에서도 돌아갈 주소를 고른다", () => {
  const parse = vi.spyOn(URL, "parse").mockImplementation(() => {
    throw new TypeError("URL.parse is not a function");
  });
  expect(safeReturnTo("/rooms/3")).toBe("/rooms/3");
  expect(safeReturnTo("//")).toBe("/rooms");
  parse.mockRestore();
});

test("돌아갈 곳이 회의실 목록이면 주소에 붙이지 않는다", () => {
  expect(entryPath("/login", "/rooms")).toBe("/login");
  expect(entryPath("/login", "/rooms/3?day=2")).toBe("/login?next=%2Frooms%2F3%3Fday%3D2");
});
