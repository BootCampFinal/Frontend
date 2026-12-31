"use client";

import { createContext, use, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { noJourney, type RoomValues } from "@/entities/room";

export const emptyRoom: RoomValues = { name: "", description: "", startDate: null, endDate: null, ...noJourney };
const Draft = createContext<[RoomValues, Dispatch<SetStateAction<RoomValues>>] | null>(null);

/** 만들기 창을 닫았다가 다시 열어도 적은 내용이 남게, 창보다 바깥에서 들고 있는다. */
export function RoomDraft({ children }: { children: ReactNode }) {
  return <Draft value={useState(emptyRoom)}>{children}</Draft>;
}

export function useRoomDraft() {
  const draft = use(Draft);
  if (!draft) throw new Error("CreateRoomDialog는 RoomDraft 안에서만 쓴다");
  return draft;
}
