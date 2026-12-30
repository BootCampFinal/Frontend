import { ApiError, connectRoom, type Schemas } from "@/shared/api";
import { fetchRoomState } from "../api/fetch-room-state";

type Filled<T> = { [Key in keyof T]: NonNullable<T[Key]> };
/** 회의실 화면에 그리는 것 전부. */
export type RoomState = Filled<Omit<Schemas["RoomStateView"], "myEditRequest">> & Pick<Schemas["RoomStateView"], "myEditRequest">;

/** closed: 지워졌거나 일행이 아님. failed: 처음부터 불러오지 못함 */
export type RoomProblem = "closed" | "failed";

type Listener = { onState: (state: RoomState) => void; onProblem: (problem: RoomProblem) => void };

/**
 * 회의실을 불러오고, 다른 사람이 바꿀 때마다 새 내용을 알린다.
 * 한 번에 하나씩만 불러서, 늦게 온 옛 응답이 새 내용을 덮는 일이 없다.
 */
export function followRoom(roomId: number, { onState, onProblem }: Listener) {
  let state: RoomState | undefined;
  let newest = 0; // 신호로 들은 가장 새 버전
  let online: number[] | undefined; // 받는 중에 온 신호의 접속자. 응답에 든 것보다 새것이다
  let loading: Promise<void> | undefined;
  let gone = false;
  let disconnect = () => {};

  /** 이미 받는 중이면 그것을 같이 기다린다. */
  const load = () =>
    (loading ??= loadUntilNewest().finally(() => {
      loading = undefined;
    }));

  async function loadUntilNewest() {
    let target;
    do {
      target = newest;
      online = undefined;
      const found = await fetchRoomState(roomId, state?.version);
      if (gone) return;
      const current = found.changed || !state ? (found as RoomState) : state;
      state = { ...current, onlineMemberIds: online ?? found.onlineMemberIds };
      onState(state);
    } while (newest > target && newest > state.version); // 받는 사이에 또 바뀌었다
  }

  function report(error: unknown) {
    const code = error instanceof ApiError ? error.code : "";
    // 로그인이 풀렸으면 LoginRedirect가 로그인 화면으로 보낸다
    if (gone || code === "AUTH_REQUIRED") return;
    if (code === "NOT_FOUND" || code === "INVALID_INPUT") onProblem("closed");
    else if (!state) onProblem("failed"); // 이미 열었으면 보던 내용을 그대로 둔다
  }

  function connect() {
    if (gone) return;
    disconnect = connectRoom(roomId, {
      onSignal({ version, onlineMemberIds }) {
        if (!state) return true;
        newest = version;
        online = onlineMemberIds;
        state = { ...state, onlineMemberIds };
        onState(state);
        return version > state.version;
      },
      refresh: () =>
        load().catch((error) => {
          report(error);
          throw error;
        }),
    });
  }

  load().then(connect, report);

  return {
    /** 내가 바꾼 것처럼 신호를 기다리지 않고 바로 받을 때 부른다. */
    reload: () => void load().catch(report),
    stop() {
      gone = true;
      disconnect();
    },
  };
}
