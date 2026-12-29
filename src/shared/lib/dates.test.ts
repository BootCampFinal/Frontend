import { expect, test } from "vitest";
import { periodText, stayText } from "./dates";

test("기간을 읽기 쉽게 적는다", () => {
  expect(periodText({ startDate: null, endDate: null })).toBe("날짜 미정");
  expect(periodText({ startDate: "2027-02-06", endDate: "2027-02-06" })).toBe("2027. 02. 06");
  expect(periodText({ startDate: "2027-02-06", endDate: "2027-02-08" })).toBe("2027. 02. 06 – 02. 08");
  expect(periodText({ startDate: "2026-12-31", endDate: "2027-01-01" })).toBe("2026. 12. 31 – 2027. 01. 01");
  expect([stayText(1), stayText(3)]).toEqual(["당일치기", "2박 3일"]);
});
