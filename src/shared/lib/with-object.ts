/** 마지막 글자의 받침. 영어처럼 읽는 법을 알 수 없으면 값이 없다. */
function finalOf(name: string): "none" | "ㄹ" | "other" | undefined {
  const last = name.match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0] ?? "";
  if (/[0-9]/.test(last)) return "178".includes(last) ? "ㄹ" : "036".includes(last) ? "other" : "none"; // 일, 칠, 팔과 영, 삼, 육
  if (!/[가-힣]/.test(last)) return undefined;
  const final = (last.charCodeAt(0) - 0xac00) % 28;
  return final === 0 ? "none" : final === 8 ? "ㄹ" : "other";
}

/** 이름 뒤에 「을」이나 「를」을 붙인다. 읽는 법을 알 수 없으면 「을(를)」이다. */
export function withObject(name: string) {
  const final = finalOf(name);
  return name + (final === undefined ? "을(를)" : final === "none" ? "를" : "을");
}

/** 이름 뒤에 「으로」나 「로」를 붙인다. 읽는 법을 알 수 없으면 「(으)로」다. */
export function withDirection(name: string) {
  const final = finalOf(name);
  return name + (final === undefined ? "(으)로" : final === "other" ? "으로" : "로");
}
