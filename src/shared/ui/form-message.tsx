/** 어느 칸의 잘못도 아닌 실패를 알린다. */
export function FormMessage({ children }: { children?: string }) {
  return (
    <p role="alert" className="text-label text-danger empty:hidden">
      {children}
    </p>
  );
}
