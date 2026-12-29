export type FieldError = { field: string; reason: string };

type Envelope<T> = {
  success: boolean;
  data: T;
  error: { code: string; message: string; fieldErrors: FieldError[]; details: unknown } | null;
};

/** 화면은 `message`가 아니라 `code`를 보고 동작을 정한다 (08 0.2). 서버에 닿지 못했으면 `code`가 `NETWORK_ERROR`다. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: FieldError[] = [],
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const authListeners = new Set<() => void>();

/** 어느 요청이든 로그인이 풀려서(`AUTH_REQUIRED`) 실패하면 불린다. 돌려받은 함수를 부르면 그만 듣는다. */
export function onAuthRequired(listener: () => void) {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

function csrfToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("XSRF-TOKEN="));
  return cookie && decodeURIComponent(cookie.slice("XSRF-TOKEN=".length));
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Path = `/api/${string}`;

/** 서버를 부르는 유일한 함수. 성공하면 공통 응답의 `data`만 돌려주고, 실패하면 `ApiError`를 던진다. 브라우저에서만 쓴다. */
export async function request<T>(method: Method, path: Path, body?: unknown): Promise<T> {
  const hadToken = csrfToken() !== undefined;
  try {
    return await send<T>(method, path, body);
  } catch (error) {
    // 첫 저장이 CSRF 쿠키보다 먼저 가면 거절되고, 그 응답에 쿠키가 온다. 저장된 것이 없으므로 한 번 더 보낸다
    const tooEarly = method !== "GET" && !hadToken && error instanceof ApiError && error.code === "FORBIDDEN";
    if (tooEarly && csrfToken()) return send<T>(method, path, body);
    throw error;
  }
}

async function send<T>(method: Method, path: Path, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = csrfToken();
  if (method !== "GET" && token) headers["X-XSRF-TOKEN"] = token;

  let status = 0;
  let envelope: Envelope<T> | null = null;
  try {
    const response = await fetch(path, { method, headers, body: JSON.stringify(body) });
    status = response.status;
    envelope = await response.json();
  } catch {
    // 연결이 안 되거나 JSON이 아닌 응답. 아래에서 NETWORK_ERROR가 된다
  }

  if (envelope?.success) return envelope.data;
  if (envelope?.error) {
    const { code, message, fieldErrors, details } = envelope.error;
    if (code === "AUTH_REQUIRED") authListeners.forEach((listener) => listener());
    throw new ApiError(status, code, message, fieldErrors, details);
  }
  throw new ApiError(status, "NETWORK_ERROR", "서버에 연결하지 못했습니다.");
}
