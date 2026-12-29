import Image from "next/image";
import { NoticeScreen } from "@/shared/ui";
import { BrokenRoad } from "./broken-road";
import { GuideMap } from "./guide-map";

const toRooms = { href: "/rooms", action: "내 회의실로 가기" };

/** 초대 링크가 7일이 지났거나 새 링크로 바뀌었을 때 (410). 로그인하지 않았으면 일행인지 알 수 없어서 로그인부터 하게 한다. */
export const InviteExpired = ({ loginHref }: { loginHref?: string }) => (
  <NoticeScreen
    art={<BrokenRoad />}
    title="만료된 링크입니다"
    description={
      loginHref
        ? "이미 일행이면 로그인해서 들어갈 수 있어요. 아니면 초대해 준 사람에게 새 링크를 부탁해 주세요."
        : "초대해 준 사람에게 새 링크를 부탁해 주세요."
    }
    {...(loginHref ? { href: loginHref, action: "로그인하기" } : toRooms)}
  />
);

/** 초대 코드가 없을 때 (404) */
export const InviteNotFound = () => (
  <NoticeScreen
    art={<GuideMap />}
    title="없는 링크입니다"
    description="주소를 다시 확인하거나 초대해 준 사람에게 물어봐 주세요."
    {...toRooms}
  />
);

/** 이미 8명이 찼을 때 (409) */
export const RoomFull = () => (
  <NoticeScreen
    art={<Image src="/images/pair.svg" alt="" width={188} height={169} className="sm:h-[136.2px] sm:w-[151.5px]" />}
    title="인원이 다 찼습니다"
    description="회의실에는 8명까지 들어올 수 있어요. 초대해 준 사람에게 알려 주세요."
    {...toRooms}
  />
);

/** 인터넷이 끊겼거나 서버에 문제가 있어 초대를 확인하지 못했을 때 */
export const InviteLoadFailed = ({ onRetry }: { onRetry: () => void }) => (
  <NoticeScreen
    art={<Image src="/images/coral-map.svg" alt="" width={127} height={164} className="sm:h-[137px] sm:w-[106px]" />}
    title="초대를 확인하지 못했어요"
    description="인터넷 연결을 확인하고 다시 눌러 주세요."
    onRetry={onRetry}
    {...toRooms}
  />
);
