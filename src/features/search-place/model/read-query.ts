/** 종류로 알아듣는 말 (08 API-22). 서버가 알아듣는 말이 늘면 여기에도 더한다. */
const TYPES = ["카페", "커피숍", "커피", "맛집", "음식점", "식당", "명소", "관광지"];
const NEAR = "근처";

/** 서버처럼 띄어 쓴 단어로 나누고 기호를 뺀다. */
const wordsOf = (text: string) =>
  text
    .split(/[\s\p{Z}]+/u)
    .map((word) => word.replace(/[^\p{L}\p{M}\p{N}]/gu, ""))
    .filter((word) => word !== "");

/** 검색어가 무엇을 기준으로 찾는 말인지 읽는다. */
export function readQuery(text: string) {
  const all = wordsOf(text);
  const words = all.filter((word) => word !== NEAR);
  const near = words.length < all.length;
  return {
    /** 찾을 말이 있다. 띄어쓰기나 기호, 「근처」뿐이면 찾지 않는다. */
    searchable: words.length > 0,
    near,
    /** 보고 있는 지도에 따라 결과가 달라진다. 지역이나 가게 이름을 적으면 어디를 보든 같다. */
    followsMap: words.length > 0 && (near || words.every((word) => TYPES.includes(word))),
  };
}
