import Image from "next/image";
import { NoticeScreen } from "@/shared/ui";
import { SpinningSign } from "./spinning-sign";

const toRooms = { href: "/rooms", action: "내 회의실로 가기" };

/** 회의실이 지워졌거나 일행이 아닐 때 (404) */
export const RoomNotFound = () => (
  <NoticeScreen
    art={<SpinningSign />}
    title={
      <>
        삭제되었거나
        <br />
        들어갈 수 없는 회의실입니다
      </>
    }
    description="방장이 회의실을 지웠거나, 이제 일행이 아니에요."
    {...toRooms}
  />
);

/** 인터넷이 끊겼거나 서버에 문제가 있어 회의실을 받지 못했을 때 */
export const RoomLoadFailed = ({ onRetry }: { onRetry: () => void }) => (
  <NoticeScreen
    art={<Image src="/images/coral-map.svg" alt="" width={127} height={164} className="sm:h-[137px] sm:w-[106px]" />}
    title="회의실을 불러오지 못했어요"
    description="인터넷 연결을 확인하고 다시 눌러 주세요."
    onRetry={onRetry}
    {...toRooms}
  />
);
