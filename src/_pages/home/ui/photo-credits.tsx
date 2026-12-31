import { Fragment } from "react";
import { PHOTOS } from "../model/photos";

/** 사진을 만든 사람과 라이선스. */
export function PhotoCredits() {
  return (
    <footer className="mx-auto w-full max-w-[1252px] px-5 pt-5 pb-[34px] text-tag leading-[18.6px] break-keep text-ink-faint lg:px-10 lg:pt-[31px]">
      사진{" "}
      {PHOTOS.map(({ file, name, author, license }, order) => (
        <Fragment key={file}>
          {order > 0 && " · "}
          {name} {author} (
          <a
            href={license.href}
            target="_blank"
            rel="noreferrer"
            className="hover:underline focus-visible:outline-2 focus-visible:outline-navy"
          >
            {license.name}
          </a>
          )
        </Fragment>
      ))}
    </footer>
  );
}
