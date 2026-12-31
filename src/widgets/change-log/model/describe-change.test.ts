import { expect, test } from "vitest";
import type { Change } from "../api/fetch-changes";
import { describeChange } from "./describe-change";

const say = (changed: Partial<Change>) => {
  const { did, detail } = describeChange({
    id: 1, memberId: 1, nickname: "영희", action: "UPDATE", targetType: "PLAN_ITEM", targetId: 1, targetName: "태종대",
    field: null, oldValue: null, newValue: null, changedAt: "2027-01-04T03:00:00Z", ...changed,
  });
  return `${did} | ${detail}`;
};

test("칸 이름을 쉬운 말로 바꾸고 전 값과 새 값을 함께 적는다", () => {
  expect(say({ field: "memo", oldValue: "점심", newValue: "산책" })).toBe("메모를 바꿨어요 | 태종대 · 점심 → 산책");
  expect(say({ field: "memo", newValue: "산책" })).toBe("메모를 적었어요 | 태종대 · 산책");
  expect(say({ field: "memo", oldValue: "점심" })).toBe("메모를 지웠어요 | 태종대 · 점심");
  expect(say({ field: "startTime", newValue: "17:00" })).toBe("시각을 정했어요 | 태종대 · 17:00");
  expect(say({ targetType: "PLACE", field: "folderId", oldValue: "기본 폴더", newValue: "바다" })).toBe("폴더를 바꿨어요 | 태종대 · 기본 폴더 → 바다");
});

test("이름을 바꾼 것은 이름을 두 번 적지 않는다", () => {
  expect(say({ targetType: "FOLDER", targetName: "바다", field: "name", oldValue: "산", newValue: "바다" })).toBe("폴더 이름을 바꿨어요 | 산 → 바다");
  expect(say({ targetType: "ROOM", targetName: "부산", field: "endDate", oldValue: "2027-01-23", newValue: "2027-01-24" })).toBe("여행 종료일을 바꿨어요 | 1월 23일 토 → 1월 24일 일");
});

test("교통수단은 쉬운 이름으로 적는다", () => {
  const room = { targetType: "ROOM", targetName: "부산" };
  expect(say({ ...room, field: "transport", oldValue: "TRAIN", newValue: "PLANE" })).toBe("교통수단을 바꿨어요 | 기차 → 비행기");
  expect(say({ ...room, field: "destination", newValue: "제주" })).toBe("도착지를 정했어요 | 제주");
});

test("위치는 숫자를 보여 주지 않는다", () => {
  expect(say({ targetType: "PLACE", field: "location", oldValue: "35.1,129.1", newValue: "35.2,129.2" })).toBe("후보지 위치를 바꿨어요 | 태종대");
});

test("다른 날로 옮긴 것과 같은 날에서 순서만 바꾼 것을 나눈다", () => {
  const move = { action: "MOVE", field: "dayNumber" };
  expect(say({ ...move, oldValue: "1", newValue: "2" })).toBe("다른 날로 옮겼어요 | 태종대 · 1일차 → 2일차");
  expect(say({ ...move, newValue: "3" })).toBe("다른 날로 옮겼어요 | 태종대 · 날짜 미정 → 3일차");
  expect(say({ ...move, oldValue: "2", newValue: "2" })).toBe("순서를 바꿨어요 | 태종대 · 2일차");
  expect(say({ ...move })).toBe("순서를 바꿨어요 | 태종대 · 날짜 미정");
});

test("담고 지우고 되돌린 것을 적는다", () => {
  expect(say({ action: "CREATE", targetType: "PLACE" })).toBe("후보지를 담았어요 | 태종대");
  expect(say({ action: "DELETE" })).toBe("일정에서 뺐어요 | 태종대");
  expect(say({ action: "UNDO", targetType: "PLACE" })).toBe("지운 후보지를 되돌렸어요 | 태종대");
});

test("모르는 기록이 와도 화면이 깨지지 않는다", () => {
  expect(say({ action: "MERGE", targetType: "STAY" })).toBe("내용을 바꿨어요 | 태종대");
  expect(say({ field: "color", oldValue: "빨강", newValue: "파랑" })).toBe("내용을 바꿨어요 | 태종대 · 빨강 → 파랑");
});
