"use client";

import type { RoomState } from "@/entities/room";
import { LinkRolePicker } from "@/features/change-link-role";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";
import { useInvite } from "../model/use-invite";
import { InviteFailed } from "./invite-failed";
import { InviteLink, InviteLinkLoading } from "./invite-link";
import { MemberList } from "./member-list";

type Props = {
  roomId: number;
  members: RoomState["members"];
  myMemberId: number;
  onlineMemberIds: number[];
  onClose: () => void;
  /** 회의실 내용을 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 초대와 일행 창(S-05). 열려 있는 동안에만 그린다. */
export function InviteDialog({ roomId, members, myMemberId, onlineMemberIds, onClose, onChanged }: Props) {
  const { invite, failed, retry } = useInvite(roomId);
  const owner = members.find(({ role }) => role === "OWNER");
  const mine = owner?.id === myMemberId;
  const code = failed ? null : invite?.code;
  const width = failed ? "sm:w-[460px]" : code ? "sm:w-[500px]" : "sm:w-[480px]";

  let content = <InviteLinkLoading className="bg-field" />;
  if (failed) content = <InviteFailed onRetry={retry} />;
  else if (invite && !code) {
    // 한계: 방장의 「새 링크 만들기」 버튼은 29번 이슈에서 넣는다.
    content = (
      <>
        <WarningBox
          tone="apricot"
          title="초대 링크가 만료됐어요"
          detail={
            mine
              ? "링크는 7일 동안 쓸 수 있어요. 새 링크 만들기는 아직 준비 중이에요."
              : `새 링크는 방장만 만들 수 있어요. ${owner?.nickname} 님에게 부탁해 주세요.`
          }
        />
        <PrimaryButton onClick={onClose} className="h-[52px] w-full">
          알겠어요
        </PrimaryButton>
        {mine && <p className="text-label break-keep text-ink-soft">전 링크로 이미 들어온 일행은 그대로 있어요.</p>}
      </>
    );
  }

  return (
    <Dialog onClose={onClose} labelledBy="invite-title" sheet={!code} className={`bg-white ${width}`}>
      <DialogHeader id="invite-title" title="초대하기" sheet={!code} onClose={onClose} />
      {invite && code ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-3 pb-5 sm:gap-5 sm:px-[31px] sm:pt-5 sm:pb-[31px]">
          <InviteLink code={code} className="bg-field" />
          {mine && <LinkRolePicker roomId={roomId} first={invite.linkRole} onChanged={onChanged} />}
          <div className="h-px shrink-0 bg-line" />
          <MemberList members={members} myMemberId={myMemberId} onlineMemberIds={onlineMemberIds} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">{content}</div>
      )}
    </Dialog>
  );
}
