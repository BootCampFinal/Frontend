import type { ReactNode } from "react";

/** 화면 아래에 뜨는 짧은 안내. 내용이 없으면 보이지 않는다. */
export function Toast({ children }: { children?: ReactNode }) {
  return (
    <p
      role="status"
      className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 text-label font-bold whitespace-nowrap text-white empty:hidden"
    >
      {children}
    </p>
  );
}
