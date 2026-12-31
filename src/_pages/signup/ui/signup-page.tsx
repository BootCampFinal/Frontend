import { safeReturnTo } from "@/shared/lib";
import { SignupEntry } from "./signup-entry";

export async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = safeReturnTo((await searchParams).next);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <SignupEntry next={next} />
    </main>
  );
}
