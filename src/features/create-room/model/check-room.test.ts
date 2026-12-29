import { expect, test } from "vitest";
import { checkRoom } from "./check-room";

const room = { name: "부산 2박", description: "", startDate: null, endDate: null };

test("t07 이름만 적으면 만들 수 있다", () => {
  expect(checkRoom(room)).toEqual({});
});

test("t08 이름을 비우거나 빈칸만 적으면 알린다", () => {
  expect(checkRoom({ ...room, name: "" }).name).toBe("회의실 이름을 적어 주세요.");
  expect(checkRoom({ ...room, name: "   " }).name).toBe("회의실 이름을 적어 주세요.");
});

test("t09 이름은 30자까지다", () => {
  expect(checkRoom({ ...room, name: "가".repeat(30) })).toEqual({});
  expect(checkRoom({ ...room, name: "가".repeat(31) }).name).toBe("30자까지 적을 수 있어요.");
});

test("설명은 200자까지다", () => {
  expect(checkRoom({ ...room, description: "가".repeat(200) })).toEqual({});
  expect(checkRoom({ ...room, description: "가".repeat(201) }).description).toBe("200자까지 적을 수 있어요.");
});

test("이모지는 서버처럼 한 글자로 센다", () => {
  expect(checkRoom({ ...room, name: "🏝".repeat(30) })).toEqual({});
});

test("t10 시작일을 포함해 30일은 된다", () => {
  expect(checkRoom({ ...room, startDate: "2027-01-15", endDate: "2027-02-13" })).toEqual({});
});

test("t11 31일부터는 며칠을 줄일지 알린다", () => {
  const check = (endDate: string) => checkRoom({ ...room, startDate: "2027-01-01", endDate }).period;
  expect(check("2027-01-31")?.title).toBe("31일을 골랐어요");
  expect(check("2027-01-31")?.detail).toContain("하루를 줄여 주세요");
  expect(check("2027-02-02")?.detail).toContain("3일을 줄여 주세요");
});

test("t12 종료일이 시작일보다 빠르면 알린다", () => {
  const { period } = checkRoom({ ...room, startDate: "2027-02-06", endDate: "2027-02-05" });
  expect(period?.title).toBe("돌아오는 날이 가는 날보다 빨라요");
});

test("t13 시작일만 있으면 종료일을 고르라고 한다", () => {
  const { period } = checkRoom({ ...room, startDate: "2027-02-06" });
  expect(period?.title).toBe("돌아오는 날을 골라 주세요");
});
