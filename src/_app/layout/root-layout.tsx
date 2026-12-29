import type { ReactNode } from "react";
import { Noto_Sans_KR } from "next/font/google";
import "../styles/globals.css";
import { LoginRedirect } from "./login-redirect";

const noto = Noto_Sans_KR({ weight: ["400", "700"], preload: false, variable: "--font-noto" });

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={noto.variable}>
      <body className="bg-white font-sans text-ink">
        <LoginRedirect />
        {children}
      </body>
    </html>
  );
}
