"use client";

import { useState } from "react";
import type { RoomState } from "@/entities/room";
import { LinkRolePicker } from "@/features/change-link-role";
import { LeaveRoomDialog } from "@/features/leave-room";
import { RemoveMemberDialog } from "@/features/remove-member";
import { useRenewInvite } from "@/features/renew-invite";
import { Dialog, DialogHeader } from "@/shared/ui";
import { isOnline } from "../model/is-online";
import { useInvite } from "../model/use-invite";
import { AskOwner, InviteExpired, RenewFailed } from "./invite-expired";
import { InviteFailed } from "./invite-failed";
import { InviteLink, InviteLinkLoading } from "./invite-link";
import { LeaveRow } from "./leave-row";
import { MemberDialog } from "./member-dialog";
import { MemberList } from "./member-list";

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  members: RoomState["members"];
  myMemberId: number;
  onlineMemberIds: number[];
  onClose: () => void;
  /** 회의실 내용을 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 초대와 일행 창(S-05). 열려 있는 동안에만 그린다. */
export function InviteDialog({ roomId, version, members, myMemberId, onlineMemberIds, onClose, onChanged }: Props) {
  const [removals, setRemovals] = useState<{ memberId: number; savedAt: number }[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [picked, setPicked] = useState<{ memberId: number; removing: boolean }>();

  // 내보낸 것이 회의실 상태에 들어올 때까지 목록에서 먼저 뺀다
  const shown = members.filter(({ id }) => !removals.some(({ memberId, savedAt }) => memberId === id && savedAt > version));
  const { invite, outdated, failed, retry, setInvite } = useInvite(roomId, shown.map(({ id }) => id).join());
  const { renew, renewing, renewFailed } = useRenewInvite(roomId, setInvite);

  const owner = members.find(({ role }) => role === "OWNER");
  const mine = owner?.id === myMemberId;
  const target = shown.find(({ id }) => id === picked?.memberId);
  if (picked && !target) setPicked(undefined); // 고른 사람이 그사이 나갔다

  if (leaving) return <LeaveRoomDialog key="leave" roomId={roomId} onStay={() => setLeaving(false)} />;
  if (target && picked?.removing) {
    return (
      <RemoveMemberDialog
        key="remove"
        roomId={roomId}
        member={target}
        onRemoved={(savedAt = version + 1) => {
          setRemovals([...removals, { memberId: target.id, savedAt }]);
          onChanged();
        }}
        onStay={() => setPicked({ memberId: target.id, removing: false })}
        onClose={() => setPicked(undefined)}
      />
    );
  }
  if (target) {
    return (
      <MemberDialog
        key="member"
        nickname={target.nickname}
        online={isOnline(target.id, { myMemberId, onlineMemberIds })}
        onRemove={() => setPicked({ memberId: target.id, removing: true })}
        onClose={() => setPicked(undefined)}
      />
    );
  }

  const code = failed ? null : invite?.code;
  const stuck = failed || (renewFailed && !code);
  const width = stuck ? "sm:w-[460px]" : code ? "sm:w-[500px]" : "sm:w-[480px]";

  let content = <InviteLinkLoading className="bg-field" />;
  if (failed) content = <InviteFailed onRetry={retry} />;
  else if (stuck) content = <RenewFailed onRetry={renew} />;
  else if (invite && mine) content = <InviteExpired renewing={renewing} onRenew={renew} />;
  else if (invite) content = <AskOwner owner={owner?.nickname} onClose={onClose} />;

  return (
    <Dialog key="invite" onClose={onClose} labelledBy="invite-title" sheet={!code} className={`bg-white ${width}`}>
      <DialogHeader id="invite-title" title="초대하기" sheet={!code} onClose={onClose} />
      {invite && code ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-3 pb-5 sm:gap-5 sm:px-[31px] sm:pt-5 sm:pb-[31px]">
          {outdated ? <InviteLinkLoading className="shrink-0 bg-field" /> : <InviteLink code={code} className="bg-field" />}
          {mine && (
            <LinkRolePicker
              roomId={roomId}
              first={invite.linkRole}
              onChanged={(linkRole) => {
                setInvite((now) => now && { ...now, linkRole }); // 일행 창에 다녀와도 고른 것이 보이게 한다
                onChanged();
              }}
            />
          )}
          <div className="h-px shrink-0 bg-line" />
          <MemberList
            members={shown}
            myMemberId={myMemberId}
            onlineMemberIds={onlineMemberIds}
            onManage={mine ? (memberId) => setPicked({ memberId, removing: false }) : undefined}
          />
          <LeaveRow mine={mine} onLeave={() => setLeaving(true)} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
          {content}
          {!mine && (invite || failed) && <LeaveRow mine={false} onLeave={() => setLeaving(true)} />}
        </div>
      )}
    </Dialog>
  );
}
