const HOME = "/rooms";
const BASE = "http://mijeong.invalid";
const isEntry = (pathname: string) => pathname === "/login" || pathname === "/signup";
/** 로그인하지 않아도 볼 수 있는 화면. 초대받은 사람에게는 로그인하기 전에 회의실 이름부터 보여 준다. */
export const isOpenToAll = (pathname: string) => isEntry(pathname) || pathname.startsWith("/i/");

/** `URL.parse`는 iOS 17 이하에 없어서 쓰지 않는다. */
function parse(next: string) {
  try {
    return new URL(next, BASE);
  } catch {
    return null;
  }
}

/** 로그인한 뒤 갈 주소. 우리 사이트 안의 주소만 받고, 아니면 회의실 목록으로 보낸다. */
export function safeReturnTo(next: string | string[] | undefined) {
  if (typeof next !== "string" || !next.startsWith("/")) return HOME;
  const url = parse(next);
  // 「/..//다른사이트」는 정리하면 「//다른사이트」가 되어 밖으로 나간다
  if (url?.origin !== BASE || url.pathname.startsWith("//") || isEntry(url.pathname)) return HOME;
  return url.pathname + url.search + url.hash;
}

/** 로그인이나 가입 화면 주소에 돌아갈 곳을 붙인다. */
export const entryPath = (path: "/login" | "/signup", next: string) =>
  next === HOME ? path : `${path}?next=${encodeURIComponent(next)}`;
