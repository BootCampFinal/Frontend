"use client";

import { Nickname, useMe } from "@/entities/user";

/** 닉네임만 불러와 보인다. 불러오지 못한 것은 내 정보 화면에서 알린다. */
export function MyNickname() {
  const { me } = useMe();
  return <Nickname>{me?.nickname}</Nickname>;
}
