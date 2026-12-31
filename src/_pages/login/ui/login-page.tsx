import { SkipIfLoggedIn } from "@/entities/user";
import { LoginForm } from "@/features/login";
import { safeReturnTo } from "@/shared/lib";

export async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeReturnTo((await searchParams).next);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <SkipIfLoggedIn next={next} />
      <LoginForm next={next} />
    </main>
  );
}
