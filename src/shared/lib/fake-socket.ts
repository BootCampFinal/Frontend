import { vi } from "vitest";

/** 테스트에서만 쓰는 가짜 WebSocket. `vi.stubGlobal("WebSocket", FakeSocket)`로 끼운다. */
export class FakeSocket {
  static all: FakeSocket[] = [];
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onclose?: () => void;
  close = vi.fn(() => this.onclose?.());
  constructor(readonly url: URL) {
    FakeSocket.all.push(this);
  }
  /** 서버가 보내는 신호 (08 API-43) */
  send(version: number, onlineMemberIds = [1]) {
    this.onmessage?.({ data: JSON.stringify({ version, onlineMemberIds }) });
  }
}

/** 가장 나중에 연 연결 */
export const socket = () => FakeSocket.all[FakeSocket.all.length - 1];
