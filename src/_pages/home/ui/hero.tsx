import Image from "next/image";
import { entryPath } from "@/shared/lib";
import { PrimaryLink } from "@/shared/ui";
import { PHOTOS } from "../model/photos";

const NEW_ROOM = "/rooms/new";

/** 홈의 첫 소개. 로그인하지 않았으면(guest) 아래에 회의실이 없어서 남는 높이를 채우고, 만들기는 로그인부터 하게 한다. */
export function Hero({ guest }: { guest: boolean }) {
  return (
    <section className={`bg-white ${guest ? "lg:flex lg:flex-1 lg:items-center" : ""}`}>
      <div
        className={`mx-auto grid w-full max-w-[1252px] px-5 pt-2.5 pb-[22px] sm:py-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:px-10 lg:pt-20 ${guest ? "lg:pb-[108px]" : "lg:pb-[86px]"}`}
      >
        <div className="break-keep lg:mt-[30px]">
          <h1 className="text-title font-bold lg:text-[66.6px] lg:leading-[85.2px] lg:tracking-[-0.03em]">
            목적지는 <span className="text-navy">미정</span>,<br />
            옆자리는 <span className="text-navy">확정</span>.
          </h1>
          <p className="mt-1 text-body text-ink-soft lg:mt-4 lg:text-[17.7px] lg:leading-[30px] lg:whitespace-nowrap">
            각자 가고 싶은 곳을 모아 <br className="sm:hidden" />
            우리만의 여행 일정을 만들어 보세요.
          </p>
        </div>
        <div className="relative mt-4 flex w-full max-w-[598px] gap-[9px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:block lg:aspect-[598/399] lg:justify-self-end">
          <Image
            src="/images/home/plane.svg"
            alt=""
            width={191}
            height={82}
            className="absolute top-[-4.76%] left-[45.15%] w-[31.94%] max-lg:hidden"
          />
          {PHOTOS.map(({ file, name, place }) => (
            <Image
              key={file}
              src={`/images/home/${file}.jpg`}
              alt={name}
              width={304}
              height={675}
              sizes="(min-width: 640px) 150px, 25vw"
              loading="eager"
              className={`aspect-[80/150] min-w-0 flex-1 rounded-full object-cover lg:absolute lg:aspect-auto lg:h-[77.44%] lg:w-[23.24%] ${place}`}
            />
          ))}
        </div>
        <PrimaryLink
          icon="plus"
          href={guest ? entryPath("/login", NEW_ROOM) : NEW_ROOM}
          className="mt-[18px] h-[52px] sm:justify-self-start lg:mt-7 lg:h-[54px] lg:self-start"
        >
          회의실 만들기
        </PrimaryLink>
      </div>
    </section>
  );
}
