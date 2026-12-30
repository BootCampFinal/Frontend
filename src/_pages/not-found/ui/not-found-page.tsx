import { NoticeScreen } from "@/shared/ui";
import { PopInPin } from "./pop-in-pin";

/** 없는 주소를 열었을 때의 안내(S-09). 로그인하지 않아도 보인다. */
export function NotFoundPage() {
  return (
    <NoticeScreen
      art={<PopInPin />}
      title="없는 화면이에요"
      description="주소가 바뀌었거나 잘못 적힌 것 같아요."
      href="/"
      action="홈으로 가기"
    />
  );
}
