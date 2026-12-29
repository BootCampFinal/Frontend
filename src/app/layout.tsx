import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const noto = Noto_Sans_KR({ weight: ["400", "700"], preload: false, variable: "--font-noto" });

export const metadata: Metadata = {
  title: "미정(美定)",
  description: "함께 여행 갈 사람들이 같은 일정을 동시에 고치는 여행플래너",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={noto.variable}>
      <body className="bg-white font-sans text-ink">{children}</body>
    </html>
  );
}
