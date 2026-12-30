import { textLength } from "@/shared/lib";

export const DESCRIPTION_MAX = 500;

const tooLong = (text: string, most: number) => (textLength(text) > most ? `${most}자까지 적을 수 있어요.` : undefined);

/** 규칙은 Docs의 API-23과 API-24를 따른다. 앞뒤 빈칸을 뺀 글을 넣는다. */
export const checkName = (name: string) => (name ? tooLong(name, 100) : "장소 이름을 적어 주세요.");
export const checkDescription = (description: string) => tooLong(description, DESCRIPTION_MAX);
