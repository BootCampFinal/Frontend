import Image from "next/image";
import Link from "next/link";

/** 초대 링크를 연 사람에게 처음 보이는 화면(S-06). 회의실 이름이 없으면 아직 확인하는 중이다. */
export function InviteCard({ roomName, loginHref }: { roomName?: string; loginHref: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="flex h-[77px] shrink-0 items-center border-b border-line bg-white px-11 max-sm:hidden">
        <Image src="/images/logo.svg" alt="미정" width={91} height={34} />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        <div className="flex w-full flex-col items-center text-center break-keep sm:max-w-[460px] sm:rounded-[20px] sm:bg-white sm:px-[34px] sm:py-9 sm:shadow-card">
          <Image
            src="/images/yellow-ticket.svg"
            alt=""
            width={184}
            height={195}
            className="mb-[25px] sm:mb-[21px] sm:h-[162.6px] sm:w-[153.6px]"
          />
          {roomName === undefined ? (
            <p role="status" className="py-4 text-body text-ink-soft">
              초대를 확인하는 중이에요.
            </p>
          ) : (
            <>
              <p className="text-body text-ink-soft sm:text-label">함께 여행을 짜자고 초대받았어요</p>
              <h1 className="mt-1.5 max-w-full text-title font-bold wrap-anywhere text-ink-strong">{roomName}</h1>
              <p className="mt-2 text-body text-ink-soft">로그인하면 바로 들어가요.</p>
              {/* 한계: 카카오와 구글 버튼은 35번 이슈에서 이 위에 넣는다. */}
              <Link
                href={loginHref}
                className="mt-[30px] flex h-[52px] w-full items-center justify-center gap-[9px] rounded-xl border border-line bg-white text-body font-bold transition hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:mt-[26px]"
              >
                <Image src="/images/icons/mail.svg" alt="" width={19} height={19} />
                이메일로 시작하기
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
