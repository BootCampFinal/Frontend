import Image from "next/image";

const block = "shrink-0 bg-line/75 motion-safe:animate-pulse";
const rows = (count: number, height: string) =>
  Array.from({ length: count }, (_, index) => <div key={index} className={`${block} w-full rounded-xl ${height}`} />);

export function RoomLoading() {
  return (
    <div role="status" className="flex h-dvh flex-col bg-white">
      <span className="sr-only">회의실을 불러오는 중이에요.</span>
      <div className="flex h-[60px] shrink-0 items-center justify-between px-4 lg:h-[77px] lg:border-b lg:border-line lg:pr-6 lg:pl-8">
        <div className="flex items-center gap-[18px]">
          <Image src="/images/logo.svg" alt="" width={91} height={34} className="max-lg:hidden" />
          <div className={`${block} h-5 w-[140px] rounded-lg lg:h-[22px] lg:w-[170px]`} />
        </div>
        <div className={`${block} h-9 w-[90px] rounded-xl lg:h-10 lg:w-[110px]`} />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[300px] shrink-0 flex-col gap-3 overflow-hidden border-r border-line px-3 py-6 lg:flex">
          <div className={`${block} h-[22px] w-[90px] rounded-lg`} />
          {rows(5, "h-[104px]")}
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 overflow-hidden p-4 lg:w-[372px] lg:py-6">
          <div className={`${block} h-11 w-full rounded-xl lg:hidden`} />
          <div className={`${block} h-5 w-[110px] rounded-lg lg:h-[22px] lg:w-20`} />
          {rows(6, "h-[84px] lg:h-[82px]")}
        </div>
        <div className="hidden flex-1 flex-col items-center justify-center gap-3 bg-map lg:flex">
          <Image src="/images/coral-map.svg" alt="" width={106} height={137} />
          <p className="text-body font-bold">지도를 펴고 있어요</p>
        </div>
      </div>
    </div>
  );
}
