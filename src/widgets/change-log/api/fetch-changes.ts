import { request, type Schemas } from "@/shared/api";

export type Change = Schemas["ChangeView"];
export type ChangePage = Schemas["ChangePageView"];

/** 최근 것부터 50개씩 온다. `before`를 주면 그 기록보다 오래된 것이 온다 (API-42). */
export const fetchChanges = (roomId: number, before?: number) =>
  request<ChangePage>("GET", `/api/rooms/${roomId}/changes${before ? `?before=${before}` : ""}`);
