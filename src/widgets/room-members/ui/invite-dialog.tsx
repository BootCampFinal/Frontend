"use client";

import { useState } from "react";
import type { RoomState } from "@/entities/room";
import { LinkRolePicker } from "@/features/change-link-role";
import { useChangeRole, type RoleChange } from "@/features/change-role";
import { LeaveRoomDialog } from "@/features/leave-room";
import { RemoveMemberDialog } from "@/features/remove-member";
import { useRenewInvite } from "@/features/renew-invite";
import { Dialog, DialogHeader, WarningBox } from "@/shared/ui";
import { isOnline } from "../model/is-online";
import { useInvite } from "../model/use-invite";
import { useMembers } from "../model/use-members";
import { AskOwner, InviteExpired, RenewFailed } from "./invite-expired";
import { InviteFailed } from "./invite-failed";
import { InviteLink, InviteLinkLoading } from "./invite-link";
import { LeaveRow } from "./leave-row";
import { MemberDialog } from "./member-dialog";
import { MemberList } from "./member-list";
import { RequestBox } from "./request-box";

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  members: RoomState["members"];
  /** 답을 기다리는 편집 권한 요청. 방장에게만 온다. */
  editRequests: RoomState["editRequests"];
  myMemberId: number;
  onlineMemberIds: number[];
  onClose: () => void;
  /** 회의실 내용을 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 초대와 일행 창(S-05). 열려 있는 동안에만 그린다. */
export function InviteDialog({ roomId, onClose, onChanged, ...state }: Props) {
  const { members, myMemberId, onlineMemberIds } = state;
  const [leaving, setLeaving] = useState(false);
  const [picked, setPicked] = useState<{ memberId: number; removing: boolean }>();

  const { shown, requests, addChange } = useMembers(state);
  const { invite, outdated, failed, retry, setInvite } = useInvite(roomId, shown.map(({ id }) => id).join());
  const { renew, renewing, renewFailed } = useRenewInvite(roomId, setInvite);
  const { saving, problem, allDone, decide, openToAll } = useChangeRole(roomId, saveChange);

  const owner = members.find(({ role }) => role === "OWNER");
  const mine = owner?.id === myMemberId;
  const target = shown.find(({ id }) => id === picked?.memberId);
  if (picked && !target) setPicked(undefined); // 고른 사람이 그사이 나갔다

  function saveChange(change: RoleChange & { gone?: boolean }) {
    addChange(change);
    onChanged();
  }

  if (leaving) return <LeaveRoomDialog key="leave" roomId={roomId} onStay={() => setLeaving(false)} />;
  if (target && picked?.removing) {
    return (
      <RemoveMemberDialog
        key="remove"
        roomId={roomId}
        member={target}
        onRemoved={(savedAt) => saveChange({ memberId: target.id, savedAt, gone: true })}
        onStay={() => setPicked({ memberId: target.id, removing: false })}
        onClose={() => setPicked(undefined)}
      />
    );
  }
  if (target) {
    return (
      <MemberDialog
        key="member"
        roomId={roomId}
        member={target}
        online={isOnline(target.id, { myMemberId, onlineMemberIds })}
        onChanged={saveChange}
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
            tools={
              mine
                ? {
                    ...{ requests, saving, problem, allDone },
                    onManage: (memberId) => setPicked({ memberId, removing: false }),
                    onDecide: decide,
                    onOpenToAll: openToAll,
                  }
                : undefined
            }
          />
          <LeaveRow mine={mine} onLeave={() => setLeaving(true)} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-col gap-4 px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
          {content}
          {mine && (invite || failed) && requests.length > 0 && (
            <>
              <div className="h-px shrink-0 bg-line" />
              {problem && <WarningBox title="권한을 바꾸지 못했어요" detail={problem} />}
              <ul aria-label="편집 권한 요청" className="flex flex-col gap-1 overflow-y-auto max-sm:max-h-[40dvh]">
                {requests.map((request) => {
                  const index = shown.findIndex(({ id }) => id === request.memberId);
                  return (
                    <li key={request.id}>
                      <RequestBox
                        nickname={shown[index].nickname}
                        index={index}
                        online={isOnline(request.memberId, { myMemberId, onlineMemberIds })}
                        saving={saving}
                        onDecide={(approve) => decide(request, approve)}
                      />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {!mine && (invite || failed) && <LeaveRow mine={false} onLeave={() => setLeaving(true)} />}
        </div>
      )}
    </Dialog>
  );
}
