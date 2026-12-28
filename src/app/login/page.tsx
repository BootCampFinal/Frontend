import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = { title: "로그인 · 미정(美定)" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <LoginForm />
    </main>
  );
}
