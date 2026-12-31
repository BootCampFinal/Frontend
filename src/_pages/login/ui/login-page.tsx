import { safeReturnTo } from "@/shared/lib";
import { LoginEntry } from "./login-entry";

export async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <LoginEntry next={next === undefined ? undefined : safeReturnTo(next)} error={error?.toString()} />
    </main>
  );
}
