# 미정(美定) Frontend

화면 코드를 두는 레포. Next.js, TypeScript, Tailwind CSS.

- 기획과 기능 규칙은 Docs 레포에 있다. 이 레포 옆에 `docs` 폴더로 받는다.
- API 타입은 Backend에서 자동 생성한다.

## 실행 방법

필요한 것: Node.js 24.15 이상(테스트 도구에 필요하다). 지금은 환경변수가 없다.

```powershell
npm install
npm run dev
```

http://localhost:3000 을 연다. IntelliJ에서는 이 폴더를 열고 `package.json`의 `dev` 옆 실행 버튼을 눌러도 된다.

| 명령 | 하는 일 |
|---|---|
| `npm run lint` | 코드 검사 |
| `npm run build` | 타입 검사와 빌드 |
| `npm test` | 테스트를 한 번 실행한다. 고치는 동안 계속 실행하려면 `npx vitest` |

## CSS와 테스트

- CSS는 Tailwind CSS 4를 쓴다. 함께 쓰는 색과 글자 크기는 `src/app/globals.css`의 `@theme`에 이름을 붙여 둔다.
- 테스트는 Vitest와 Testing Library로 쓴다. 테스트할 파일 옆에 `이름.test.tsx`로 둔다.

## 폴더

`src/features`와 `src/shared`는 처음 쓸 때 만든다. 이름과 의존 방향은 Docs의 `conventions.md`를 따른다.
