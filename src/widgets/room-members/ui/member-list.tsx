import Image from "next/image";
import { ROLE_NAMES, type Role, type RoomState } from "@/entities/room";
import { PrimaryButton, WarningBox } from "@/shared/ui";
import { isOnline } from "../model/is-online";
import { MemberFace, OnlineMark } from "./member-face";
import { RequestBox } from "./request-box";

type Request = RoomState["editRequests"][number];

/** 방장만 하는 일. */
type OwnerTools = {
  requests: Request[];
  saving: boolean;
  /** 저장하지 못했을 때의 안내 */
  problem?: string;
  /** 「모두 함께 고치기」를 마쳤다. */
  allDone: boolean;
  onManage: (memberId: number) => void;
  onDecide: (request: Request, approve: boolean) => void;
  onOpenToAll: (viewerIds: number[]) => void;
};

type Props = Pick<RoomState, "members" | "myMemberId" | "onlineMemberIds"> & { tools?: OwnerTools };

/** 회의실 일행. */
export function MemberList({ members, myMemberId, onlineMemberIds, tools }: Props) {
  const viewerIds = members.filter(({ role }) => role === "VIEWER").map(({ id }) => id);

  return (
    <section aria-labelledby="members-title" className="flex shrink-0 flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <h3 id="members-title" className="text-label font-bold text-ink-soft">
          일행 {members.length}명
        </h3>
        {tools && viewerIds.length > 0 && (
          <PrimaryButton
            disabled={tools.saving}
            onClick={() => tools.onOpenToAll(viewerIds)}
            className="h-9 enabled:bg-navy-soft enabled:text-navy enabled:hover:brightness-95"
          >
            모두 함께 고치기
          </PrimaryButton>
        )}
        {tools && (
          <p role="status" className="flex items-center gap-[5px] text-caption text-[#1f7a5c] empty:hidden">
            {tools.allDone && viewerIds.length === 0 && (
              <>
                <Image src="/images/icons/check.svg" alt="" width={15} height={15} />
                모두 함께 고칠 수 있어요
              </>
            )}
          </p>
        )}
      </div>
      {tools?.problem && (
        <div className="pt-2 pb-1.5">
          <WarningBox title="권한을 바꾸지 못했어요" detail={tools.problem} />
        </div>
      )}
      <ul className="flex flex-col gap-1">
        {members.map(({ id, nickname, role }, index) => {
          const online = isOnline(id, { myMemberId, onlineMemberIds });
          const request = tools?.requests.find(({ memberId }) => memberId === id);
          if (tools && request) {
            return (
              <li key={id}>
                <RequestBox
                  {...{ nickname, index, online }}
                  saving={tools.saving}
                  onDecide={(approve) => tools.onDecide(request, approve)}
                />
              </li>
            );
          }
          return (
            <li key={id} className="flex h-14 items-center gap-[11px]">
              <MemberFace nickname={nickname} index={index} />
              <span className="flex min-w-0 flex-1 items-center gap-[7px]">
                <span className="truncate text-body font-bold">{nickname}</span>
                {id === myMemberId && <span className="shrink-0 text-caption text-ink-faint">나</span>}
                {online && <OnlineMark />}
              </span>
              {tools && role !== "OWNER" ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  disabled={tools.saving}
                  onClick={() => tools.onManage(id)}
                  className="relative flex h-9 shrink-0 cursor-pointer items-center gap-[5px] rounded-[9px] border border-line bg-white pr-2 pl-3 text-label font-bold after:absolute after:-inset-1 hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy disabled:cursor-default disabled:text-ink-faint"
                >
                  <span className="sr-only">{nickname} 님 관리, </span>
                  {ROLE_NAMES[role as Role]}
                  <Image src="/images/icons/down.svg" alt="" width={15} height={15} />
                </button>
              ) : (
                <span className="flex shrink-0 items-center gap-[5px] px-3 text-label font-bold text-ink-soft">
                  {role === "OWNER" && <Image src="/images/icons/crown.svg" alt="" width={15} height={15} />}
                  {ROLE_NAMES[role as Role]}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
