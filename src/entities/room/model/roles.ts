export type Role = "OWNER" | "EDITOR" | "VIEWER"; // 08 0.4. API 문서에는 그냥 글자로 나온다

export const ROLE_NAMES: Record<Role, string> = { OWNER: "방장", EDITOR: "편집자", VIEWER: "뷰어" };
