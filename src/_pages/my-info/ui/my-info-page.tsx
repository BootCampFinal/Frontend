"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useMemberColor } from "@/entities/room";
import { Nickname, useMe, type Me } from "@/entities/user";
import { NicknameDialog } from "@/features/change-nickname";
import { LogoutDialog } from "@/features/logout";
import { MemberColorPicker } from "@/features/pick-member-color";
import { PrimaryButton, Toast, type ToastContent } from "@/shared/ui";
import { TopMenu } from "@/widgets/top-menu";

const card = "w-full rounded-[18px] border border-line bg-white";
const row =
  "flex h-[62px] cursor-pointer items-center gap-3 px-[22px] text-left text-body font-bold transition-colors hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy";

/** 내 정보. 어떤 계정으로 로그인했는지 보고, 닉네임을 바꾸고, 로그아웃한다 (F-AUTH-03). */
export function MyInfoPage() {
  const { me, setMe, failed, retry } = useMe();
  const [renaming, setRenaming] = useState(false);
  const [toast, setToast] = useState<ToastContent>();
  const [leaving, setLeaving] = useState(false);

  let profile = <Loading />;
  if (failed) profile = <LoadFailed onRetry={retry} />;
  else if (me) profile = <Profile me={me} onRename={() => setRenaming(true)} />;

  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <TopMenu>
        <Nickname>{me?.nickname}</Nickname>
      </TopMenu>
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-5 pt-5 pb-16 sm:pt-9">
        <h1 className="text-notice font-bold text-ink-strong sm:text-screen">내 정보</h1>
        <div className={`${card} flex min-h-[102px] items-center gap-[15px] px-[22px] py-5 max-sm:flex-wrap max-sm:px-4`}>{profile}</div>
        <MemberColorPicker />
        <Link href="/rooms" className={`${card} ${row}`}>
          <Image src="/images/icons/people.svg" alt="" width={19} height={19} />
          <span className="flex-1">내 회의실</span>
          <Image src="/images/icons/right-soft.svg" alt="" width={17} height={17} />
        </Link>
        <button type="button" onClick={() => setLeaving(true)} className={`${card} ${row}`}>
          <Image src="/images/icons/leave.svg" alt="" width={19} height={19} />
          로그아웃
        </button>
      </main>
      {/* 인터넷이 끊긴 뒤에는 받을 수 없으므로 실패를 알릴 그림을 미리 받아 둔다 */}
      <Image src="/images/icons/warning.svg" alt="" width={18} height={18} loading="eager" className="hidden" />
      {me && renaming && (
        <NicknameDialog
          nickname={me.nickname}
          onClose={() => setRenaming(false)}
          onChanged={(changed, notice) => {
            setMe(changed);
            setRenaming(false);
            setToast(notice);
          }}
        />
      )}
      <Toast toast={toast} onToast={setToast} />
      {leaving && <LogoutDialog onStay={() => setLeaving(false)} />}
    </div>
  );
}

const circle = "flex size-[60px] shrink-0 max-sm:size-[52px] items-center justify-center rounded-full border-[3.75px] border-white";

function Profile({ me, onRename }: { me: Me; onRename: () => void }) {
  const colorOf = useMemberColor();
  return (
    <>
      <span aria-hidden="true" style={colorOf(0)} className={`${circle} text-[24.4px] font-bold text-navy max-sm:text-[21.1px]`}>
        {Array.from(me.nickname)[0]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <p className="text-panel font-bold break-all">{me.nickname}</p>
        {/* 소셜로 가입하면 이메일이 없을 수 있다 */}
        {me.email && (
          <p title={me.email} className="truncate text-label text-ink-soft">
            {me.email}
          </p>
        )}
      </div>
      <PrimaryButton tone="soft" onClick={onRename} className="h-11">
        닉네임 바꾸기
      </PrimaryButton>
    </>
  );
}

function Loading() {
  return (
    <div role="status" className="flex w-full items-center gap-[15px]">
      <span className="sr-only">내 정보를 불러오는 중이에요.</span>
      <span className={`${circle} bg-line/75 motion-safe:animate-pulse`} />
      <span className="flex flex-col gap-3 motion-safe:animate-pulse">
        <span className="h-[22px] w-24 rounded-lg bg-line/75" />
        <span className="h-3.5 w-[190px] rounded-lg bg-line/75" />
      </span>
    </div>
  );
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <span className={`${circle} bg-danger-soft`}>
        <Image src="/images/icons/warning.svg" alt="" width={24} height={24} />
      </span>
      <div role="alert" className="flex min-w-0 flex-1 flex-col gap-px break-keep">
        <p className="text-panel font-bold">내 정보를 불러오지 못했어요</p>
        <p className="text-label text-ink-soft">인터넷 연결을 확인하고 다시 눌러 주세요.</p>
      </div>
      <PrimaryButton tone="soft" onClick={onRetry} className="h-11 max-sm:w-full">
        다시 불러오기
      </PrimaryButton>
    </>
  );
}
