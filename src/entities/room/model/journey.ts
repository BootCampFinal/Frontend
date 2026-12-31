/** 어디서 어디로 무엇을 타고 가는지. 티켓에 보이는 값이고, 칸마다 정하지 않아도 된다. */
export type Journey = { departure: string | null; destination: string | null; transport: string | null };

export const noJourney: Journey = { departure: null, destination: null, transport: null };

/** 티켓 색은 타고 가는 것을 따라간다. */
export const TRANSPORTS = [
  { code: "PLANE", name: "비행기", tone: "sky" },
  { code: "TRAIN", name: "기차", tone: "apricot" },
  { code: "BUS", name: "버스", tone: "yellow" },
  { code: "CAR", name: "자동차", tone: "green" },
  { code: "SHIP", name: "배", tone: "teal" },
] as const;

export const findTransport = (code?: string | null) => TRANSPORTS.find((each) => each.code === code);

export const REGIONS = [
  { name: "수도권", places: ["서울", "인천", "수원", "가평", "파주"] },
  { name: "강원", places: ["강릉", "속초", "춘천", "평창", "동해", "양양"] },
  { name: "충청", places: ["대전", "세종", "청주", "천안", "단양", "공주", "부여", "태안", "보령"] },
  { name: "전라", places: ["광주", "전주", "여수", "순천", "목포", "군산", "남원", "담양", "보성"] },
  { name: "경상", places: ["부산", "대구", "울산", "경주", "포항", "안동", "통영", "거제", "남해", "창원", "진주"] },
  { name: "섬", places: ["제주", "서귀포", "울릉도"] },
];
