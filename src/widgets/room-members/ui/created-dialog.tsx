"use client";

import { Ticket, type RoomState } from "@/entities/room";
import { periodText } from "@/shared/lib";
import { Dialog, PrimaryButton } from "@/shared/ui";
import { useInvite } from "../model/use-invite";
import { InviteFailed } from "./invite-failed";
import { InviteLink, InviteLinkLoading } from "./invite-link";
import { InviteTicket } from "./invite-ticket";

/** 회의실을 만든 직후에 한 번 뜨는 창. 넓은 화면은 가운데 창, 좁은 화면은 한 화면을 다 쓴다. */
export function CreatedDialog({ room, onClose }: { room: RoomState["room"]; onClose: () => void }) {
  const { invite, failed, retry } = useInvite(room.id);
  const paint = "bg-white sm:bg-field";

  return (
    <Dialog onClose={onClose} labelledBy="created-title" className="bg-page sm:w-[470px] sm:bg-white">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-4 pb-4 sm:items-center sm:gap-[18px] sm:px-[31px] sm:pt-7 sm:pb-0 sm:text-center">
        <div className="-mx-4 shrink-0 max-sm:hidden">
          <InviteTicket roomName={room.name} dates={periodText(room)} />
        </div>
        <h2 id="created-title" className="flex h-14 shrink-0 items-center px-1 text-panel font-bold sm:-mb-3 sm:h-auto sm:px-0 sm:text-notice">
          회의실을 만들었어요
        </h2>
        <div className="shrink-0 sm:hidden">
          <Ticket {...room} myRole="OWNER" memberCount={1} />
        </div>
        <p className="mt-1.5 text-panel font-bold text-ink-strong sm:hidden">이제 일행을 불러 볼까요?</p>
        <p className="text-body break-keep text-ink-soft sm:hidden">
          링크를 받은 사람은 로그인하면 바로 들어와요. 8명까지 함께할 수 있어요.
        </p>
        <p className="-mx-2.5 text-label break-keep text-ink-soft max-sm:hidden">
          링크를 보내면 일행이 바로 들어올 수 있어요. 나까지 8명까지 함께해요.
        </p>
        {failed && <InviteFailed onRetry={retry} />}
        {!failed && !invite && <InviteLinkLoading className={paint} />}
        {!failed && invite?.code && <InviteLink code={invite.code} className={paint} />}
      </div>
      <div className="shrink-0 border-t border-line bg-white px-5 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:hidden">
        <PrimaryButton onClick={onClose} className="h-[54px] w-full">
          회의실로 들어가기
        </PrimaryButton>
      </div>
      <div className="shrink-0 px-[31px] pt-[18px] pb-[31px] max-sm:hidden">
        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full cursor-pointer rounded-xl text-body font-bold text-navy hover:bg-navy-soft focus-visible:outline-2 focus-visible:outline-navy"
        >
          먼저 혼자 둘러보기
        </button>
      </div>
    </Dialog>
  );
}
