const BY_SA = "https://creativecommons.org/licenses/by-sa";

/** 홈의 계절 사진. 만든 사람과 라이선스를 화면에서 빼면 안 된다. place는 넓은 화면에서 놓이는 자리다. */
export const PHOTOS = [
  {
    file: "spring",
    name: "진해 벚꽃길",
    author: "Sam Ng",
    license: { name: "CC BY-SA 2.0", href: `${BY_SA}/2.0/` },
    place: "lg:top-[15.29%] lg:left-0",
  },
  {
    file: "summer",
    name: "보성 녹차밭",
    author: "lumoplank",
    license: { name: "CC0", href: "https://creativecommons.org/publicdomain/zero/1.0/" },
    place: "lg:top-0 lg:left-[25.59%]",
  },
  {
    file: "autumn",
    name: "내장산 우화정",
    author: "Tung Thanh Dang",
    license: { name: "CC BY-SA 3.0", href: `${BY_SA}/3.0/` },
    place: "lg:top-[22.56%] lg:left-[51.17%]",
  },
  {
    file: "winter",
    name: "눈 온 경복궁",
    author: "Korea.net",
    license: { name: "CC BY-SA 2.0", href: `${BY_SA}/2.0/` },
    place: "lg:top-[9.02%] lg:left-[76.76%]",
  },
];
