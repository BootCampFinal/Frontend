import Link from "next/link";

// 한계: 회의실 화면(S-04)의 자리만 잡아 둔다. 6번 이슈에서 이 파일을 실제 화면으로 바꾼다.
export function RoomPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-page px-6 text-center">
      <h1 className="text-notice font-bold text-ink-strong">회의실 화면을 준비하고 있어요</h1>
      <Link href="/rooms" className="text-body font-bold text-navy hover:underline">
        내 회의실로 돌아가기
      </Link>
    </main>
  );
}
