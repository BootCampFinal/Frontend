"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

// 달력이 오늘 날짜로 시작해서, 배포할 때 미리 그려 두면 날짜가 어긋난다
const CreateRoomDialog = dynamic(() => import("@/features/create-room").then((feature) => feature.CreateRoomDialog), {
  ssr: false,
});

/** 회의실 만들기(S-03). 뒤에는 _pages/rooms의 목록이 그대로 보인다. */
export function CreateRoomPage() {
  const router = useRouter();
  // 뒤로 가기를 눌렀을 때 이 창이 다시 열리지 않게 push가 아니라 replace다
  return (
    <CreateRoomDialog
      onClose={() => router.replace("/rooms", { scroll: false })}
      onCreated={(id) => router.replace(`/rooms/${id}?created=1`)}
    />
  );
}
