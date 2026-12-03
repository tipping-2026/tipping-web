# 티핑 웹 (tipping-web)

조건부 공동구매 서비스 "티핑"의 프론트엔드. 분산시스템아키텍처특론 기말 과제.
React + Vite + TypeScript + Tailwind CSS + React Router + TanStack Query. 화면 문구는 한국어, 모바일 우선(사용자) / 데스크톱 우선(관리자).

- 백엔드: `../tipping` (REST, `docs/api.md`가 계약) · 가짜 결제대행사: `../tipping-fake-pg`
- 디자인: Figma "티핑 — UI 디자인 (기말)" (색·글꼴·화면 구성 참고)

## 실행 (개발)

준비: Node 22 이상, 백엔드(8080)와 가짜 PG(8090) 실행 중.

```bash
npm install
npm run dev          # http://localhost:5173
```

- Vite dev 서버가 `/api` 를 `http://localhost:8080` 으로 프록시한다(SSE 포함). 서버는 CORS를 열지 않으므로 브라우저는 항상 같은 출처(`/api`)로 부른다.
- 시연 계정(로컬 전용): 관리자 `admin@tipping.dev`, 사용자 `user1~5@tipping.dev` — 비밀번호는 백엔드 README 참고.
- 백엔드 실행: `../tipping` 에서 `docker compose up -d` 후 `./gradlew bootRun`.

## 빌드 · 린트 · 테스트

```bash
npm run build        # 타입 검사(tsc -b) + vite build → dist/
npm run lint         # ESLint
npm test             # Vitest + Testing Library (1회 실행). 감시 모드는 npm run test:watch
```

테스트가 확인하는 것: API 클라이언트(봉투 풀기·오류 코드·401 처리·네트워크 오류), 서버 시각 기준 카운트다운(브라우저 시계가 틀려도 정확), 결제 화면이 `GET /api/payment-methods`·`GET /api/item-types` 응답대로 수단과 입력 항목을 그리는지, 대기 화면 표시.

## Docker 실행

```bash
docker build -t tipping-web .
docker run --rm -p 8081:80 -e BACKEND_URL=http://host.docker.internal:8080 tipping-web
# http://localhost:8081
```

- 멀티스테이지: node로 빌드 → nginx로 정적 파일 제공.
- `nginx.conf`는 템플릿이다. nginx 공식 이미지가 시작할 때 `BACKEND_URL` 환경변수를 넣어 준다(`/etc/nginx/templates`, `NGINX_ENVSUBST_FILTER=BACKEND_URL`). **끝에 `/`를 붙이지 않는다.**
- SPA fallback(`try_files … /index.html`), `/api/` → 백엔드 프록시, `/api/sse/` 는 `proxy_buffering off` + 읽기 제한 1시간.
- 결제 뒤 돌아오는 주소는 백엔드의 `FRONT_RETURN_URL`(예: `http://localhost:8081/payments/return`)과 이 앱의 `/payments/return` 경로가 맞아야 한다.

## Vercel 배포

`vercel.json`이 레포 루트에 있다(Vite 프레임워크, 빌드 `npm run build` → `dist`, SPA fallback: 모든 경로 → `/index.html`). Docker/nginx 배포와 별개로 그대로 유지한다.

### API 주소 정하기 (둘 중 하나)

1. **같은 출처 `/api` + rewrite** (`VITE_API_BASE_URL` 비움, 기본값): 백엔드 주소가 정해지면 `vercel.json`의 `rewrites` **맨 앞**(SPA fallback보다 앞)에 추가한다. 앞에 있어야 `/api`가 `index.html`로 먹히지 않는다.

   ```json
   "rewrites": [
     { "source": "/api/:path*", "destination": "https://<백엔드>/api/:path*" },
     { "source": "/(.*)", "destination": "/index.html" }
   ]
   ```

2. **백엔드 직접 호출**: Vercel 환경변수 `VITE_API_BASE_URL=https://<백엔드>`(끝에 `/` 없이)를 넣고 다시 배포한다. 이때는 백엔드가 CORS를 열어야 한다(현재 서버는 열지 않음 — 1번을 권장). API와 SSE 주소 모두 이 값을 기준으로 만든다.

- 지금은 백엔드 주소가 없어 rewrite를 넣지 않았다. 넣기 전에는 `/api` 호출이 `index.html`(200, HTML)로 응답되어 화면이 "네트워크/응답 오류"로 보인다.
- `VITE_` 값은 빌드 때 번들에 들어가므로 바꾸면 **다시 배포**해야 한다.

### SSE와 폴링

Vercel을 거치는 프록시는 장시간 연결(SSE)이 끊길 수 있다. 이 앱은 **폴링이 기본**이고 SSE는 개선이라, 끊겨도 모든 화면이 동작한다(알림 수 30초, 대기 1.5초, 결제 결과 1초 폴링). 연결이 불안정하면 `VITE_SSE_ENABLED=false`로 SSE를 끄고 배포한다.

### 결제 결과 returnUrl

결제 뒤 PG가 사용자를 돌려보내는 화면 경로는 **`/payments/return`** 이다(PG가 `?participationId=<id>`를 붙여 돌려보내고, 화면은 쿼리의 `result`를 믿지 않고 서버의 `payment-result`를 폴링한다). 백엔드 `FRONT_RETURN_URL`은 배포 주소에 이 경로를 붙여 맞춘다.

| 배포 | `FRONT_RETURN_URL` |
| --- | --- |
| 로컬 dev | `http://localhost:5173/payments/return` |
| Docker | `http://localhost:8081/payments/return` (실행 포트에 맞춤) |
| Vercel | `https://<프론트 도메인>/payments/return` |

## 환경변수

`VITE_` 접두사만 브라우저에 노출된다(비밀값 금지). 예시는 `.env.example`, 실제 값은 `.env.local`(git 제외).

| 이름 | 기본 | 뜻 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | (빈 값 = 같은 출처 `/api`) | API 주소 앞부분. 빌드 때 번들에 들어간다 |
| `VITE_DEV_PROXY_TARGET` | `http://localhost:8080` | dev 서버가 `/api` 를 넘길 백엔드 |
| `VITE_SSE_ENABLED` | `true` | 실시간 알림(SSE) 사용. `false`면 폴링만 쓴다 |
| `VITE_CAPTCHA_PROVIDER` | `dev` | 확인 문제 위젯. `dev` = "로봇이 아닙니다" 체크(개발용 검증기, 답 `pass`), `turnstile` = Cloudflare Turnstile(서버 `CAPTCHA_PROVIDER=turnstile`과 맞출 것) |
| `BACKEND_URL` | `http://host.docker.internal:8080` | (Docker 런타임) nginx가 `/api` 를 넘길 백엔드 |

## 구조

```
src/
  api/         client.ts(봉투 풀기·401 처리) · endpoints.ts · types.ts · authStore.ts(JWT localStorage)
  auth/        AuthContext(로그인 상태·/api/me) · guards(RequireAuth/RequireAdmin)
  lib/         time.ts(서버 벽시계 파싱·표시) · serverClock.ts(서버 시각 기준 카운트다운) · errors.ts(오류 코드→한국어)
  components/  ui.tsx(버튼·입력·칩·배지·바텀시트…) · PaymentForm · FieldControl · GroupBuyCard …
  layouts/     UserLayouts(하단 탭 / 탭 없는 흐름) · AdminLayout(사이드바)
  pages/       사용자 화면 · pages/admin 관리자 화면
```

### 설계 메모

- **서버 시각 기준**: 오픈 카운트다운·결제 10분은 응답의 `serverTime`과 "응답을 받은 뒤 흐른 시간"으로 계산한다. 브라우저 시계는 쓰지 않는다. 시각 문자열(KST, 시간대 없음)은 벽시계 값으로만 다뤄 브라우저 시간대와 무관하다.
- **폴링이 기본, SSE는 개선**: 대기 1.5초·결제 결과 1초·내 참여 5초·알림 수 30초 폴링. SSE(`/api/sse/subscribe?token=`)가 오면 해당 조회를 즉시 다시 부른다. SSE가 안 돼도 모든 화면이 동작한다. (EventSource가 헤더를 못 붙여 토큰이 쿼리에 실린다 — 서버가 `/api/sse/` 경로에만 허용)
- **동적 화면(QA-1)**: 결제 수단·물품 종류·종류별 입력 항목은 `GET /api/payment-methods`, `GET /api/item-types` 응답으로만 그린다. 서버에 새 수단/종류가 추가되면 프론트 코드 수정 없이 나타난다(항목 이름은 `lib/fields.ts`에 한글 라벨이 있으면 쓰고, 없으면 키 그대로).
- **결제 결과는 서버 조회로**: PG가 돌려보내는 주소의 `result` 쿼리는 믿지 않고 `payment-result`를 폴링한다.

## 화면 ↔ 기능 ID

| 경로 | 화면 | 기능 ID | 로그인 |
| --- | --- | --- | --- |
| `/signup` | 회원가입 | U-01 | - |
| `/login` | 로그인(관리자면 `/admin` 으로) | U-02 | - |
| `/` | 공구 목록(모집 중·예정·마감 탭), 종 아이콘 | U-03 | - |
| `/group-buys/:id` | 공구 상세: 서버 시각 카운트다운, 오픈 알림 신청/취소, 참여하기, 확인 필요 표시 | U-04, U-05, U-06, U-15(방문 기록·위험 상태) | 보기는 불필요 |
| `/group-buys/:id/challenge` | 확인 문제 | U-15 | 필요 |
| `/group-buys/:id/wait` | 대기 화면(순번·앞 사람 수·예상 시간), 대기 나가기 | U-07, U-08 | 필요 |
| `/participations/:id/pay` | 결제 화면(10분 기한, 수단·입력 항목 동적), 결제 포기 | U-09, U-10 | 필요 |
| `/payments/return`, `/participations/:id/result` | 결제 결과(폴링) | U-11 | 필요 |
| `/my`, `/my/:id` | 내 참여 내역·상세, 참여 취소 | U-12, U-13 | 필요 |
| `/notifications` | 알림함(읽음·모두 읽음), 탭 배지 | U-14 | 필요 |
| `/me` | 내 정보, 로그아웃, (관리자) 관리자 페이지 링크 | U-02 | 필요 |
| `/admin` | 공구 관리 목록 | A-01 | ADMIN |
| `/admin/new` | 공구 등록 + 등록 전 확인(미리보기) | A-02, A-03 | ADMIN |
| `/admin/group-buys/:id` | 공구 현황(모집 중 수치·명단·입력 항목 집계 / 마감 후 일괄 처리 진행), 자동 새로고침 | A-04, A-05 | ADMIN |
| `/admin/payments` | 결제 기록 조회 | A-06 | ADMIN |

P-01(결제창)·P-02(장애 주입 패널)는 `../tipping-fake-pg` 앱에 있다.
