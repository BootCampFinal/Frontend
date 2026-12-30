import { useSyncExternalStore } from "react";

/** 피그마의 「일행 색」. 회의실은 최대 여덟 명이라 여덟 가지다. `white`는 흰 글자를 써야 읽히는 자리다. */
const THEMES = {
  soft: { colors: ["#ffd9d3", "#cdebdd", "#ffe7b3", "#cfe4f8", "#e2dbf6", "#d2da86", "#f5b3cc", "#86d3e6"], white: [] as number[] },
  medium: { colors: ["#ffab9e", "#66bf80", "#ffe27d", "#6fabf7", "#cdb6fb", "#b4cd4c", "#ec88ba", "#84e0e8"], white: [] as number[] },
  strong: { colors: ["#e02a2a", "#0d853a", "#ffd400", "#1a62e6", "#7527c9", "#86c80e", "#ff74b8", "#10c0d0"], white: [0, 1, 3, 4] },
};

export type MemberTheme = keyof typeof THEMES;

/** 얼굴에 넣을 스타일. 일행 순서대로 써서 같은 사람은 어디서나 같은 색이다. 글자는 네이비가 기본이다. */
export function memberColor(index: number, theme: MemberTheme = "soft") {
  const { colors, white } = THEMES[theme];
  const at = index % colors.length;
  return { backgroundColor: colors[at], ...(white.includes(at) && { color: "#ffffff" }) };
}

export const themeColors = (theme: MemberTheme) => THEMES[theme].colors;

const SAVED = "mijeong.member-color";

function readTheme(): MemberTheme {
  try {
    const saved = localStorage.getItem(SAVED);
    return saved && Object.hasOwn(THEMES, saved) ? (saved as MemberTheme) : "soft";
  } catch {
    return "soft"; // 저장을 막아 둔 브라우저
  }
}

function onThemeChange(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

/** 이 브라우저에서 고른 일행 색. 다른 탭에서 바꿔도 따라간다. */
export const useMemberTheme = () => useSyncExternalStore(onThemeChange, readTheme, (): MemberTheme => "soft");

export function saveMemberTheme(theme: MemberTheme) {
  try {
    localStorage.setItem(SAVED, theme);
  } catch {
    return; // 저장을 막아 둔 브라우저
  }
  window.dispatchEvent(new Event("storage")); // 브라우저는 다른 탭에만 알린다
}

/** 고른 색으로 `memberColor`를 부른다. */
export function useMemberColor() {
  const theme = useMemberTheme();
  return (index: number) => memberColor(index, theme);
}
