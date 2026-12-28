import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "미정(美定)",
  description: "함께 여행 갈 사람들이 같은 일정을 동시에 고치는 여행플래너",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
