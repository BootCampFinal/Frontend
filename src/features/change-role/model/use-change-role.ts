import { useState } from "react";
import type { LinkRole, RoomState } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { changeRole, decideRequest } from "../api/change-role";

/** 저장한 권한. `role`이 없으면 권한은 그대로이고 요청만 끝났다. `savedAt`은 저장된 버전이고, 그사이 끝난 일이었으면 없다. */
export type RoleChange = { memberId: number; role?: LinkRole; savedAt?: number };

const TRY_AGAIN = "인터넷 연결을 확인하고 다시 눌러 주세요.";

/** 방장이 일행의 권한을 정한다 (F-MEMBER-02). `problem`은 저장하지 못했을 때의 안내다. */
export function useChangeRole(roomId: number, onChanged: (change: RoleChange) => void) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [allDone, setAllDone] = useState(false);

  async function save(change: RoleChange, send: () => Promise<{ version: number }>) {
    try {
      onChanged({ ...change, savedAt: (await send()).version });
      return true;
    } catch (error) {
      // 그사이 요청을 그만뒀거나 나갔다. 회의실 상태를 다시 받으면 맞춰진다
      const ended = error instanceof ApiError && (error.code === "CONFLICT" || error.code === "NOT_FOUND");
      if (ended) onChanged({ memberId: change.memberId });
      return ended;
    }
  }

  async function run(work: () => Promise<boolean>, failText: string) {
    setSaving(true);
    setProblem(undefined);
    setAllDone(false);
    const done = await work();
    setSaving(false);
    if (!done) setProblem(failText);
    return done;
  }

  const change = (memberId: number, role: LinkRole) =>
    run(() => save({ memberId, role }, () => changeRole(roomId, memberId, role)), TRY_AGAIN);

  const decide = ({ id, memberId }: RoomState["editRequests"][number], approve: boolean) =>
    run(() => save({ memberId, role: approve ? "EDITOR" : undefined }, () => decideRequest(roomId, id, approve)), TRY_AGAIN);

  /** 뷰어를 모두 편집자로 바꾼다. 한꺼번에 바꾸는 API가 없어 차례로 부르고, 실패한 사람이 있어도 나머지는 바꾼다. */
  async function openToAll(viewerIds: number[]) {
    const done = await run(async () => {
      let all = true;
      for (const memberId of viewerIds) {
        const saved = await save({ memberId, role: "EDITOR" }, () => changeRole(roomId, memberId, "EDITOR"));
        all = saved && all;
      }
      return all;
    }, "아직 뷰어인 사람이 있어요. 다시 눌러 주세요.");
    setAllDone(done);
  }

  return { saving, problem, allDone, change, decide, openToAll };
}
