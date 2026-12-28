# 미정(美定) Frontend

화면 코드를 두는 레포. Next.js, TypeScript.

- 기획과 기능 규칙은 Docs 레포에 있다. 이 레포 옆에 `docs` 폴더로 받는다.
- API 타입은 Backend에서 자동 생성한다.

## 실행 방법

필요한 것: Node.js 24. 지금은 환경변수가 없다.

```powershell
npm install
npm run dev
```

http://localhost:3000 을 연다. IntelliJ에서는 이 폴더를 열고 `package.json`의 `dev` 옆 실행 버튼을 눌러도 된다.

| 명령 | 하는 일 |
|---|---|
| `npm run lint` | 코드 검사 |
| `npm run build` | 타입 검사와 빌드 |
| `npm test` | 테스트 도구를 정하기 전이라 안내만 출력한다 |

## 아직 정하지 않은 것

CSS 방식과 테스트 도구는 프론트 담당이 정한다. 테스트 도구를 정하면 `package.json`의 `test`를 바꾼다.

## 폴더

`src/features`와 `src/shared`는 처음 쓸 때 만든다. 이름과 의존 방향은 Docs의 `conventions.md`를 따른다.
