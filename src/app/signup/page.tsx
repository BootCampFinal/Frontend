import type { Metadata } from "next";
import { SignupForm } from "@/features/auth/SignupForm";

export const metadata: Metadata = { title: "회원가입 · 미정(美定)" };

export default function SignupPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <SignupForm />
    </main>
  );
}
