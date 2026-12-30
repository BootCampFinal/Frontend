/** 위쪽 메뉴에 보이는 내 닉네임. 아직 모르거나 불러오지 못했으면 자리도 없다. */
export const Nickname = ({ children }: { children?: string }) =>
  children && <span className="px-2 py-1 text-label font-bold break-all text-ink-soft">{children}</span>;
