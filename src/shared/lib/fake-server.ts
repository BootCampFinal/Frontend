import { vi } from "vitest";

/** 테스트에서만 쓰는 가짜 서버. 응답 모양은 08 명세 0.2의 예시다. */
export const younghee = { id: 1, email: "younghee@example.com", nickname: "영희" };
export const server = vi.fn<typeof fetch>();

export const accept = (data: unknown) =>
  server.mockResolvedValueOnce(Response.json({ success: true, data, error: null }));

export const refuse = (status: number, code: string, fieldErrors: { field: string; reason: string }[] = []) =>
  server.mockResolvedValueOnce(
    Response.json({ success: false, data: null, error: { code, message: "서버 문구", fieldErrors, details: null } }, { status }),
  );

/** 여러 요청이 함께 갈 때 쓴다. 「GET /api/me」마다 줄 답을 적고, 적지 않은 요청은 실패한다. 글자를 적으면 그 에러 코드로 거절한다. */
export const answer = (answers: Record<string, unknown>) =>
  server.mockImplementation(async (path, init) => {
    const data = answers[`${init?.method} ${path}`] ?? "INTERNAL_ERROR";
    if (typeof data !== "string") return Response.json({ success: true, data, error: null });
    return Response.json({ success: false, data: null, error: { code: data, message: "서버 문구", fieldErrors: [], details: null } }, { status: 400 });
  });

/** 서버로 보낸 요청을 「POST /api/auth/login」처럼 적는다. */
export const calls = () => server.mock.calls.map(([path, init]) => `${init?.method} ${path}`);
export const sentBody = () => JSON.parse(String(server.mock.lastCall?.[1]?.body));
