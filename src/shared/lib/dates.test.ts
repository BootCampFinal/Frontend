import { expect, test } from "vitest";
import { periodText, stayText, tripDates, tripText } from "./dates";

test("기간을 읽기 쉽게 적는다", () => {
  expect(periodText({ startDate: null, endDate: null })).toBe("날짜 미정");
  expect(periodText({ startDate: "2027-02-06", endDate: "2027-02-06" })).toBe("2027. 02. 06");
  expect(periodText({ startDate: "2027-02-06", endDate: "2027-02-08" })).toBe("2027. 02. 06 – 02. 08");
  expect(periodText({ startDate: "2026-12-31", endDate: "2027-01-01" })).toBe("2026. 12. 31 – 2027. 01. 01");
  expect([stayText(1), stayText(3)]).toEqual(["당일치기", "2박 3일"]);
});

test.each([
  ["2027-01-22", "2027-01-24", "1월 22일 금 – 24일 일 · 2박 3일"],
  ["2027-01-30", "2027-02-01", "1월 30일 토 – 2월 1일 월 · 2박 3일"],
  ["2026-12-31", "2027-01-01", "12월 31일 목 – 1월 1일 금 · 1박 2일"],
  ["2027-01-22", "2027-01-22", "1월 22일 금 · 당일치기"],
])("회의실 머리의 기간: %s ~ %s", (startDate, endDate, text) => {
  expect(tripText({ startDate, endDate })).toBe(text);
});

test("여행 날짜는 달과 해가 바뀌어도 이어진다", () => {
  expect(tripDates({ startDate: "2026-12-30", endDate: "2027-01-02" })).toEqual([
    "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02",
  ]);
  expect(tripDates({ startDate: null, endDate: null })).toEqual([]);
});
