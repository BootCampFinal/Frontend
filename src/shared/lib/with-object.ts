const DIGITS_WITH_FINAL = "013678"; // 영, 일, 삼, 육, 칠, 팔

/** 이름 뒤에 「을」이나 「를」을 붙인다. 영어처럼 읽는 법을 알 수 없으면 「을(를)」이다. */
export function withObject(name: string) {
  const last = name.match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0] ?? "";
  if (/[가-힣]/.test(last)) return name + ((last.charCodeAt(0) - 0xac00) % 28 > 0 ? "을" : "를");
  if (/[0-9]/.test(last)) return name + (DIGITS_WITH_FINAL.includes(last) ? "을" : "를");
  return `${name}을(를)`;
}
