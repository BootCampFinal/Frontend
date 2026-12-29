import { SkipIfLoggedIn } from "@/entities/user";
import { SignupForm } from "@/features/signup";
import { safeReturnTo } from "@/shared/lib";

export async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = safeReturnTo((await searchParams).next);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <SkipIfLoggedIn next={next} />
      <SignupForm next={next} />
    </main>
  );
}
