/** 이 탭에서 시작 애니메이션을 이미 봤는지 적어 두는 이름 */
const SEEN = "start-seen";

/**
 * 처음 보는 것이면 true이고, 봤다고 적는다.
 * 저장을 막아 둔 브라우저에서는 한 번만 보여 줄 수 없어서 보여 주지 않는다.
 */
export function claimStart() {
  try {
    if (sessionStorage.getItem(SEEN)) return false;
    sessionStorage.setItem(SEEN, "1");
    return true;
  } catch {
    return false;
  }
}

/**
 * 스크립트가 준비되기 전에 첫 화면이 번쩍 보이지 않도록, HTML을 읽는 동안 바로 앞의 덮개를 켠다.
 * 5초가 지나도 준비되지 않으면 덮개를 걷고, 시작 애니메이션은 보여 주지 않는다.
 */
export const COVER_EARLY = `(() => {
  const cover = document.currentScript.previousElementSibling;
  try { if (sessionStorage.getItem("${SEEN}")) return; } catch { return; }
  cover.hidden = false;
  setTimeout(() => {
    if (cover.dataset.start) return;
    cover.dataset.start = "late";
    cover.hidden = true;
  }, 5000);
})()`;
