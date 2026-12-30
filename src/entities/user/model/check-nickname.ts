import { textLength } from "@/shared/lib";

export const NICKNAME_RULE = "2자에서 10자까지 적어 주세요.";

/** 가입할 때와 바꿀 때 함께 쓰는 길이 규칙 (F-AUTH-01, API-06). 앞뒤 공백은 세지 않는다. 맞지 않으면 알릴 말을 돌려준다. */
export function checkNickname(nickname: string) {
  const length = textLength(nickname.trim());
  if (length < 2 || length > 10) return NICKNAME_RULE;
}
