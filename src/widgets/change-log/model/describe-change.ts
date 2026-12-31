import { findTransport } from "@/entities/room";
import { dayText, withObject } from "@/shared/lib";
import type { Change } from "../api/fetch-changes";

const DONE: Record<string, string> = {
  "CREATE ROOM": "회의실을 만들었어요",
  "CREATE FOLDER": "폴더를 만들었어요",
  "CREATE TAG": "태그를 만들었어요",
  "CREATE PLACE": "후보지를 담았어요",
  "CREATE PLAN_ITEM": "일정에 담았어요",
  "DELETE FOLDER": "폴더를 지웠어요",
  "DELETE TAG": "태그를 지웠어요",
  "DELETE PLACE": "후보지를 지웠어요",
  "DELETE PLAN_ITEM": "일정에서 뺐어요",
  "UNDO FOLDER": "지운 폴더를 되돌렸어요",
  "UNDO PLACE": "지운 후보지를 되돌렸어요",
  "UNDO PLAN_ITEM": "일정에서 뺀 곳을 되돌렸어요",
};

/** 고친 칸의 이름과, 비어 있던 칸을 채웠을 때의 말 */
const FIELDS: Record<string, [name: string, filled?: string]> = {
  "ROOM name": ["회의실 이름"],
  "ROOM description": ["회의실 설명", "적었어요"],
  "ROOM startDate": ["여행 시작일", "정했어요"],
  "ROOM endDate": ["여행 종료일", "정했어요"],
  "ROOM departure": ["출발지", "정했어요"],
  "ROOM destination": ["도착지", "정했어요"],
  "ROOM transport": ["교통수단", "정했어요"],
  "FOLDER name": ["폴더 이름"],
  "PLACE name": ["후보지 이름"],
  "PLACE description": ["후보지 설명", "적었어요"],
  "PLACE location": ["후보지 위치"],
  "PLACE folderId": ["폴더"],
  "PLACE tagId": ["태그"],
  "PLAN_ITEM startTime": ["시각", "정했어요"],
  "PLAN_ITEM memo": ["메모", "적었어요"],
};

const planDay = (day: string | null) => (day === null ? "날짜 미정" : `${day}일차`);

/** 기록 한 줄을 쉬운 말로 바꾼다. 「○○ 님이」 뒤에 올 말과, 무엇이 어떻게 바뀌었는지다. */
export function describeChange({ action, targetType, targetName, field, oldValue, newValue }: Change) {
  if (action === "MOVE") {
    const moved = oldValue !== newValue;
    return {
      did: moved ? "다른 날로 옮겼어요" : "순서를 바꿨어요",
      detail: `${targetName} · ${moved ? `${planDay(oldValue)} → ` : ""}${planDay(newValue)}`,
    };
  }

  const key = `${targetType} ${field}`;
  const [name, filled = "바꿨어요"] = FIELDS[key] ?? ["내용"];
  let verb = "바꿨어요";
  if (oldValue === null) verb = filled;
  if (newValue === null) verb = "지웠어요";
  const read = (value: string) => {
    if (field === "startDate" || field === "endDate") return dayText(value);
    return field === "transport" ? (findTransport(value)?.name ?? value) : value;
  };
  const values = field === "location" ? [] : [oldValue, newValue].filter((value) => value !== null); // 위도와 경도는 읽어도 알 수 없다
  const changed = values.map(read).join(" → ");
  // 이름을 바꿨으면 전 이름과 새 이름이 이미 보인다
  const target = action === "UPDATE" && (targetType === "ROOM" || field === "name") ? "" : targetName;
  return {
    did: action === "UPDATE" ? `${withObject(name)} ${verb}` : (DONE[`${action} ${targetType}`] ?? "내용을 바꿨어요"),
    detail: [target, changed].filter(Boolean).join(" · "),
  };
}
