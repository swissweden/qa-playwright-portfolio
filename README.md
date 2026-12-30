# Playwright QA 자동화 테스트 기록 모음

Playwright, TypeScript 기반 테스트 자동화 코드, 결함 재현 내역, CI 환경 트러블슈팅 기록 저장소

## AI 협업 및 검증 흐름

```mermaid
flowchart LR
    A[요구사항 · AI 초안] --> B[직접 검토 · 예외 보완]
    B --> C[로컬 실행 검증]
    C --> D[GitHub Actions\napi · ui · a11y]
    D --> E[QA 작업 일지 기록]
```

AI 작업 기준은 [AGENTS.md](AGENTS.md)에 정리

## 트랙 현황

| 트랙 | 대상 서비스 | 테스트 유형 | 적용 내용 | 상태 |
| :--- | :--- | :--- | :--- | :--- |
| Track 1 | SauceDemo https://www.saucedemo.com/ | UI E2E · 결함 추적 | POM, `test.fail()`, Annotation 기록, 크로스브라우저 CI | 완료 |
| Track 2 | Restful-Booker https://restful-booker.herokuapp.com/ | API 자동화 | `request` fixture 기반 인증 및 CRUD 검증, `api` 프로젝트 분리 | 완료 |
| Track 3 | SauceDemo https://www.saucedemo.com/ | 접근성 테스트 | `@axe-core/playwright`, 기록형 fixture, `a11y` 프로젝트 분리 | 완료 |

## 기술 스택 및 환경

- **테스트 프레임워크:** Playwright
- **언어:** TypeScript
- **설계 패턴:** POM
- **CI:** GitHub Actions `.github/workflows/playwright.yml`
- **접근성 검사:** `@axe-core/playwright`
- **대상 브라우저:** Chromium, Firefox, WebKit

## 폴더 구조

```text
qa-playwright-portfolio/
├── .github/
│   └── workflows/
│       └── playwright.yml
├── pages/
│   ├── LoginPage.ts
│   ├── InventoryPage.ts
│   └── CheckoutPage.ts
├── tests/
│   ├── saucedemo-login.spec.ts
│   ├── saucedemo-cart.spec.ts
│   ├── saucedemo-checkout.spec.ts
│   └── saucedemo-problem-user.spec.ts
├── tests-api/
│   ├── helpers/
│   │   └── bookingHelper.ts
│   └── restful-booker.spec.ts
├── tests-a11y/
│   ├── helpers/
│   │   └── axeFixture.ts
│   └── saucedemo-a11y.spec.ts
├── AGENTS.md
└── README.md
```

---

<details>
<summary><strong>Track 1 — SauceDemo E2E 자동화 및 결함 추적</strong></summary>

### 1. 테스트 범위

- **정상 시나리오:** `standard_user` 계정의 로그인, 상품 정렬, 장바구니 담기 및 배지 확인, 결제 완료 흐름, 필수값 누락 에러 검증
- **결함 격리 검증:** 결제 정보 3개 필드 중 한 필드씩만 공백을 입력하는 `TC-11-1` ~ `TC-11-3` 파라미터화 테스트
- **결함 계정 테스트:** `problem_user`, `performance_glitch_user` 계정의 이상 현상 재현 및 추적

### 2. 적용 방식

- **알려진 결함 추적:** 재현이 일관된 결함에 `test.fail()` 기대 실패 처리 적용
- **비결정적 성능 지연 기록:** 환경별 소요 시간이 달라지는 지연 결함은 `test.fail()` 제외, `test.info().annotations`로 실제 응답 시간 기록
- **POM 적용:** 페이지별 선택자와 동작 메서드를 `pages/` 클래스로 분리해 `tests/` 시나리오와 역할 구분

### 3. 발견 결함 요약표

| ID | 대상 계정 | 결함 내용 | 심각도 | 자동화 처리 방식 |
| :--- | :--- | :--- | :--- | :--- |
| BUG-01 | standard_user | 빈 장바구니 상태에서 결제 단계 진입 허용 | - | `test.fail()` 적용 |
| BUG-02 | standard_user | 결제 필수 입력값에 공백만 입력해도 다음 단계 진입 | - | `test.fail()` 적용 |
| BUG-03 | problem_user | 상품 목록 썸네일 이미지 중복·오표시 | 보통 | `test.fail()` 적용 |
| BUG-04 | problem_user | 일부 상품 장바구니 담기 및 제거 오작동 | 높음 | `test.fail()` 적용 |
| BUG-05 | problem_user | 상품 정렬 드롭다운 미작동 | 보통 | `test.fail()` 적용 |
| BUG-06 | problem_user | 상품 상세 페이지 이동 시 다른 상품 노출 | 높음 | `test.fail()` 적용 |
| BUG-07 | problem_user | 결제 화면 Last Name 입력 불가 및 덮어쓰기 | 높음 | `test.fail()` 적용 |
| BUG-08 | performance_glitch_user | 로그인 및 화면 이동 시 약 5초 이상 지연 발생 | 보통 | `test.info().annotations` 기록 |

### 4. 트러블슈팅 요약

- **`BUG-03` 렌더링 대기 누락**
  - **원인:** Firefox, WebKit에서 `images.count()`가 렌더링 완료 전 즉시 `0`을 반환해 `test.fail()` 조건에서 예기치 않은 통과 발생
  - **조치:** `await expect(images).toHaveCount(6)`으로 대기 후 `evaluateAll()`로 `src` 속성 수집
- **`BUG-08` 환경별 지연 편차로 인한 CI 불안정성**
  - **원인:** 로컬 WebKit은 530ms로 3초 기준 이내 통과, GitHub Actions CI에서는 WebKit 5,348ms~5,536ms 지연 및 Chromium 시도별 통과·5,362ms 지연 혼재로 실패 및 불안정 발생
  - **조치:** `test.fail()` 제거, `test.info().annotations`로 실제 로그인 소요 시간 기록

</details>

---

<details>
<summary><strong>Track 2 — Restful-Booker API 자동화</strong></summary>

### 1. 테스트 범위

- **헬스 체크:** `GET /ping` 서버 정상 응답 확인
- **인증:** `POST /auth` 정상 계정 토큰 발급 및 잘못된 계정 토큰 미발급 확인
- **생성 및 조회:** `POST /booking` 예약 생성 후 `GET /booking/{id}` 조회 데이터 일치 여부 검증
- **수정:** 토큰 인증 기반 `PUT /booking/{id}` 전체 수정 및 `PATCH /booking/{id}` 부분 수정 반영 확인
- **삭제:** 토큰 인증 기반 `DELETE /booking/{id}` 삭제 및 재조회 시 `404` 반환 검증

### 2. 적용 방식

- **프로젝트 분리:** `playwright.config.ts`에 `api` 프로젝트 별도 구성해 브라우저 중복 실행 방지 및 `tests-api/` 1회 실행 처리
- **인증 연계:** `POST /auth`로 발급받은 토큰을 `Cookie` 헤더에 담아 수정 및 삭제 요청에 전달
- **CI 연동:** 기존 `.github/workflows/playwright.yml`의 `npx playwright test` 실행 시 `api` 프로젝트 동시 수행

### 3. 테스트 항목 요약

| 메서드 | 엔드포인트 | 검증 내용 | 기대 상태 코드 |
| :--- | :--- | :--- | :--- |
| GET | `/ping` | 서버 정상 응답 확인 | `201` |
| POST | `/auth` | 정상 계정 토큰 발급 | `200` |
| POST | `/auth` | 잘못된 계정 `Bad credentials` 반환 및 토큰 미발급 | `200` |
| POST / GET | `/booking`, `/booking/{id}` | 예약 생성 및 조회 데이터 일치 검증 | `200` |
| PUT / PATCH | `/booking/{id}` | 토큰 인증 기반 전체 수정 및 부분 수정 검증 | `200` |
| DELETE / GET | `/booking/{id}` | 토큰 인증 기반 삭제 및 삭제 후 미존재 확인 | `201` / `404` |

</details>

---

<details>
<summary><strong>Track 3 — SauceDemo 접근성 테스트 (a11y)</strong></summary>

### 1. 테스트 범위

- **검사 화면 :** 로그인, 상품 목록, 장바구니, 결제 정보 입력 4개 화면
- **검사 기준 :** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`

### 2. 적용 방식

- **검사 도구 :** `@axe-core/playwright`의 `AxeBuilder`로 화면별 접근성 위반 항목 수집
- **공통 fixture :** `tests-a11y/helpers/axeFixture.ts`에서 스캔, 결과 JSON 첨부(`testInfo.attach`), 위반 요약 Annotation 기록을 한곳에 처리
- **기록형 처리 :** 직접 수정할 수 없는 외부 사이트라 위반이 있어도 테스트를 실패 처리하지 않고 결과만 남김
- **프로젝트 분리 :** `playwright.config.ts`에 `a11y` 프로젝트를 두고 Chromium 단일 환경에서 실행

### 3. 검사 항목 요약

| 테스트 ID | 검사 화면 | 검증 내용 |
| :--- | :--- | :--- |
| A11Y-01 | 로그인 | 로그인 버튼 노출 확인 후 접근성 스캔 |
| A11Y-02 | 상품 목록 | 로그인 후 상품 이미지 6개 렌더링 확인 후 접근성 스캔 |
| A11Y-03 | 장바구니 | 상품 담기 및 장바구니 진입 후 접근성 스캔 |
| A11Y-04 | 결제 정보 입력 | 결제 정보 입력 화면 진입 후 접근성 스캔 |

</details>

---

## 실행 방법

```bash
# 의존성 및 브라우저 설치
npm install
npx playwright install

# 전체 테스트 실행
npx playwright test

# API 테스트만 실행
npx playwright test --project=api

# 접근성 테스트만 실행
npx playwright test --project=a11y

# 특정 테스트 파일 실행
npx playwright test tests/saucedemo-problem-user.spec.ts

# HTML 리포트 확인
npx playwright show-report
```

## 추후 계획

- **접근성 테스트 :** 로그인 및 결제 정보 입력 에러 메시지가 뜬 화면 검사 추가
- **비기능 테스트 :** 시각적 회귀 테스트 검토
