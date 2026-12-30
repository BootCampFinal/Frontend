import { useState } from "react";
import type { RoomState } from "@/entities/room";
import type { RoleChange } from "@/features/manage-member";

type Change = RoleChange & { savedAt: number; gone?: boolean };

/** 회의실 상태의 일행과 요청에, 방금 저장해서 아직 들어오지 않은 것을 먼저 입힌다. */
export function useMembers({ version, members, editRequests }: Pick<RoomState, "version" | "members" | "editRequests">) {
  const [changes, setChanges] = useState<Change[]>([]);
  const waiting = changes.filter(({ savedAt }) => savedAt > version);
  const of = (memberId: number) => waiting.filter((change) => change.memberId === memberId);

  const shown = members
    .filter(({ id }) => !of(id).some(({ gone }) => gone))
    .map((member) => ({ ...member, role: of(member.id).findLast(({ role }) => role)?.role ?? member.role }));
  const requests = editRequests.filter(({ memberId }) => !of(memberId).length && shown.some(({ id }) => id === memberId));

  /** `savedAt`이 없으면 다음 상태가 올 때까지 입힌다. */
  const addChange = ({ savedAt = version + 1, ...change }: RoleChange & { gone?: boolean }) =>
    setChanges((list) => [...list, { ...change, savedAt }]);

  return { shown, requests, addChange };
}
