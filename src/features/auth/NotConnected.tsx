/** 서버를 연결하면 지운다. */
export function NotConnected({ show }: { show: boolean }) {
  return (
    <p
      role="status"
      className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 text-label font-bold whitespace-nowrap text-white empty:hidden"
    >
      {show && "잘 적었어요. 서버는 아직 연결하지 않았어요."}
    </p>
  );
}
