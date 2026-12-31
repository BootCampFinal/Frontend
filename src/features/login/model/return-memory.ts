import { safeReturnTo } from "@/shared/lib";

const KEY = "mijeong:return-to";
const LIFETIME = 10 * 60_000; // 서버도 카카오나 구글 화면에서 10분까지만 기다린다

/** 카카오나 구글로 떠나기 전에 돌아갈 주소를 이 탭에 적어 둔다. 서버는 늘 `/login`으로만 돌려보낸다 (API-04). */
export function rememberReturn(returnTo: string) {
  try {
    sessionStorage.setItem(KEY, `${Date.now()} ${returnTo}`);
  } catch {
    // 저장을 막아 둔 브라우저에서는 회의실 목록으로 간다
  }
}

export function recallReturn() {
  try {
    const [, at, returnTo] = /^(\d+) (.+)$/.exec(sessionStorage.getItem(KEY) ?? "") ?? [];
    return returnTo && Date.now() - Number(at) < LIFETIME ? safeReturnTo(returnTo) : undefined;
  } catch {
    return undefined;
  }
}

/** 로그인을 마치면 지운다. 남겨 두면 다음 로그인도 그 주소로 간다. */
export function forgetReturn() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 적지 못했으므로 지울 것도 없다
  }
}
