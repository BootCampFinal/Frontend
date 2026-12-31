# 미정(美定) Frontend

화면 코드를 두는 레포. Next.js, TypeScript, Tailwind CSS.

- 기획과 기능 규칙은 Docs 레포에 있다. 이 레포 옆에 `docs` 폴더로 받는다.
- API 타입은 Backend에서 자동 생성한다.

## 실행 방법

필요한 것: Node.js 24.15 이상(테스트 도구에 필요하다).

```powershell
npm install
npm run dev
```

http://localhost:3000 을 연다. IntelliJ에서는 이 폴더를 열고 `package.json`의 `dev` 옆 실행 버튼을 눌러도 된다.

| 명령 | 하는 일 |
|---|---|
| `npm run lint` | 코드 검사 |
| `npm run build` | 타입 검사와 빌드 |
| `npm run api:types` | Backend에서 API 타입을 새로 만든다. 아래 「서버 연결」을 먼저 본다 |
| `npm run fsd` | 폴더 사이의 import가 규칙에 맞는지 검사 |
| `npm test` | 테스트를 한 번 실행한다. 고치는 동안 계속 실행하려면 `npx vitest` |

## 서버 연결

- 개발 중 `/api` 요청은 `http://localhost:8080`의 Backend로 넘어간다. 다른 주소를 쓰려면 환경변수 `BACKEND_URL`에 넣고 다시 실행한다. 예: `http://localhost:9090`
- 서버는 `@/shared/api`의 `request`로만 부른다. 실패하면 `ApiError`가 나오고, 화면은 `code`를 보고 동작을 정한다.
- API 타입은 Backend를 환경변수 `SPRINGDOC_APIDOCS_ENABLED=true`로 켠 뒤 `npm run api:types`로 만든다. `src/shared/api/schema.d.ts`에 생기고, 손으로 고치지 않는다.

## 카카오맵

회의실의 지도에는 카카오맵 JavaScript 키가 필요하다. 레포 맨 위에 `.env.local`을 만들어 `NEXT_PUBLIC_KAKAO_MAP_KEY`에 넣고 다시 실행한다. 키가 없으면 지도 자리에 안내만 보이고 나머지는 그대로 쓸 수 있다.

- 키는 [카카오 개발자](https://developers.kakao.com)의 앱 설정에 있다. 키 값은 채팅이나 깃허브에 올리지 않는다.
- 지도를 띄울 주소를 그 앱의 JavaScript SDK 도메인에 등록해야 한다. 개발용은 `http://localhost:3000`이다.
- 키는 빌드할 때 코드에 들어간다. 배포할 때는 빌드하는 곳에 이 환경변수를 넣는다.

## Docker

`Dockerfile`은 배포할 이미지를 만든다. 카카오맵 키는 `--build-arg NEXT_PUBLIC_KAKAO_MAP_KEY=...`로 넣는다. `.env.local`은 이미지에 들어가지 않는다.

이 이미지는 화면만 맡는다. `/api`, `/oauth2`, `/login/oauth2`는 앞의 nginx나 ALB가 Backend로 보낸다. 서버와 DB까지 함께 켜는 방법은 Backend의 README에 있다.

## CSS와 테스트

- CSS는 Tailwind CSS 4를 쓴다. 함께 쓰는 색과 글자 크기는 `src/_app/styles/globals.css`의 `@theme`에 이름을 붙여 둔다.
- 테스트는 Vitest와 Testing Library로 쓴다. 테스트할 파일 옆에 `이름.test.tsx`로 둔다.

## 폴더

주소는 `app`, 화면 코드는 `src`에 둔다. `src`는 FSD의 여섯 층으로 나누고, 폴더는 처음 쓸 때 만든다. 이름과 의존 방향은 Docs의 `conventions.md`를 따른다.
