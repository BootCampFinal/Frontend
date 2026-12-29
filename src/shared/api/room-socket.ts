import { ApiError } from "./client";

/** 서버가 보내는 유일한 신호 (08 API-43). WebSocket이라 자동 생성 타입에는 없다. */
export type RoomSignal = { version: number; onlineMemberIds: number[] };

type RoomSocketOptions = {
  /** 새로 받을 내용이 있으면 true를 돌려준다. 그러면 `refresh`를 부른다. */
  onSignal: (signal: RoomSignal) => boolean;
  /** API-11을 불러 화면을 최신으로 맞춘다. 실패하면 그 오류를 그대로 던져야 한다. */
  refresh: () => Promise<unknown>;
};

const POLL_MS = 3_000;
const FIRST_RETRY_MS = 1_000;
const LAST_RETRY_MS = 30_000;

/**
 * 회의실의 변경 신호를 듣는다. 돌려받은 함수를 부르면 연결을 닫는다. 브라우저에서만 쓴다.
 *
 * 끊기면 `refresh`를 부르고, 성공하면 다시 연결한다. 이어질 때까지 3초마다 `refresh`를 부른다.
 * 연결되어 있어도 `refresh`가 실패하면 3초 뒤에 다시 부른다.
 * 창을 보고 있지 않으면 신호도 `refresh`도 넘기지 않다가, 돌아오면 바로 `refresh`를 부른다.
 */
export function connectRoom(roomId: number, { onSignal, refresh }: RoomSocketOptions) {
  let socket: WebSocket | null = null;
  let connected = false;
  let stopped = false;
  let refreshing = false;
  let retryMs = FIRST_RETRY_MS;
  let pollTimer: number | undefined;
  let retryTimer: number | undefined;

  function open() {
    retryTimer = undefined;
    const current = new WebSocket(socketUrl(roomId));
    socket = current;
    current.onopen = () => {
      connected = true;
      retryMs = FIRST_RETRY_MS;
      window.clearTimeout(pollTimer);
    };
    current.onmessage = (event) => {
      if (!stopped && !document.hidden && onSignal(JSON.parse(event.data))) void sync();
    };
    // 거절된 이유(401, 404)는 브라우저가 알려 주지 않아 refresh로 알아낸다
    current.onclose = () => {
      if (stopped) return;
      socket = null;
      connected = false;
      void sync();
    };
  }

  /** 최신 내용을 받는다. 연결이 없으면 다시 연결할 때를 잡고, 이어질 때까지 되풀이한다. */
  async function sync() {
    if (stopped || refreshing || document.hidden) return;
    window.clearTimeout(pollTimer);
    refreshing = true;
    let failed = false;
    try {
      await refresh();
      if (!stopped) retryLater();
    } catch (error) {
      failed = true;
      if (cannotEnter(error)) stop();
    } finally {
      refreshing = false;
    }
    if (!stopped && (failed || !connected)) pollTimer = window.setTimeout(sync, POLL_MS);
  }

  function retryLater() {
    if (socket || retryTimer !== undefined) return;
    retryTimer = window.setTimeout(open, retryMs);
    retryMs = Math.min(retryMs * 2, LAST_RETRY_MS);
  }

  function stop() {
    stopped = true;
    window.clearTimeout(pollTimer);
    window.clearTimeout(retryTimer);
    document.removeEventListener("visibilitychange", sync);
    socket?.close();
  }

  document.addEventListener("visibilitychange", sync);
  open();
  return stop;
}

/** 로그인이 풀렸거나 회의실에 들어갈 수 없으면 다시 연결해도 소용없다. */
const cannotEnter = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 404);

function socketUrl(roomId: number) {
  const url = new URL(`/api/rooms/${roomId}/ws`, window.location.href);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url;
}
