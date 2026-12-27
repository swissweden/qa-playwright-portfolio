# Playwright 기반 QA 자동화 포트폴리오

단일 웹 서비스 E2E 테스트에 그치지 않는 결함 관리, Page Object Model 구조 설계, 크로스브라우저 CI 안정화 및 향후 다양한 테스트 계층을 확장해 나가는 통합 QA 자동화 저장소

## 프로젝트 트랙 현황

| 트랙 | 대상 서비스 | 테스트 유형 | 핵심 적용 내용 | 상태 |
| :--- | :--- | :--- | :--- | :--- |
| Track 1 | SauceDemo (https://www.saucedemo.com/) | UI E2E · 결함 추적 | POM, `test.fail()`, Annotation 기록, 크로스브라우저 CI | 완료 |
| Track 2 | 공개 API 또는 별도 백엔드 (예정) | API 자동화 | `request` fixture 기반 CRUD·상태 코드·응답 검증 | 진행 예정 |

## 공통 기술 스택 및 환경

* **테스트 프레임워크:** Playwright
* **언어:** TypeScript
* **설계 패턴:** Page Object Model(POM)
* **CI/CD:** GitHub Actions (`.github/workflows/playwright.yml`)
* **대상 브라우저:** Chromium, Firefox, WebKit

## 저장소 폴더 구조

```text
qa-playwright-portfolio/
├── .github/
│   └── workflows/
│       └── playwright.yml          # GitHub Actions 크로스브라우저 CI 워크플로우
├── pages/                          # Track 1: SauceDemo Page Object 클래스
│   ├── LoginPage.ts
│   ├── InventoryPage.ts
│   └── CheckoutPage.ts
├── tests/                          # Track 1: SauceDemo E2E 및 결함 추적 테스트
│   ├── saucedemo-login.spec.ts
│   ├── saucedemo-cart.spec.ts
│   ├── saucedemo-checkout.spec.ts
│   └── saucedemo-problem-user.spec.ts
├── tests-api/                      # (예정) Track 2: API 자동화 테스트
└── README.md
```

---

<details>
<summary><strong>Track 1 — SauceDemo E2E 자동화 및 결함 추적</strong></summary>

### 1. 테스트 범위

* **정상 시나리오:** `standard_user` 계정의 로그인, 상품 정렬, 장바구니 담기 및 배지 확인, 결제 완료 흐름, 필수값 누락 에러 검증
* **결함 격리 검증:** 결제 정보 3개 필드 중 한 필드씩만 공백을 입력하는 `TC-11-1` ~ `TC-11-3` 파라미터화 테스트
* **결함 계정 탐색 및 자동화:** `problem_user`, `performance_glitch_user` 계정의 이상 현상 재현 및 추적

### 2. 핵심 전략

* **알려진 결함 추적:** 재현이 일관된 결함은 `test.fail()`로 기대 실패 처리하여 CI 파이프라인을 깨뜨리지 않으면서 결함 수정 여부를 추적합니다.
* **비결정적 성능 지연 기록:** 브라우저와 실행 환경마다 소요 시간이 달라지는 성능 지연 결함은 `test.fail()` 대신 `test.info().annotations`로 실제 응답 시간을 측정해 리포트에 남기도록 구성했습니다.
* **POM 적용:** 페이지별 선택자와 동작 메서드를 `pages/` 클래스로 분리해 `tests/`의 테스트 시나리오와 역할을 나누었습니다.

### 3. 발견 결함 요약표

| ID | 대상 계정 | 결함 내용 | 심각도 | 자동화 처리 방식 |
| :--- | :--- | :--- | :--- | :--- |
| BUG-01 | standard_user | 빈 장바구니 상태에서 결제 단계 진입 허용 | 보통 | `test.fail()` 적용 |
| BUG-02 | standard_user | 결제 필수 입력값에 공백만 입력해도 다음 단계 진입 | 높음 | `test.fail()` 적용 |
| BUG-03 | problem_user | 상품 목록 썸네일 이미지 중복·오표시 | 보통 | `test.fail()` 적용 |
| BUG-04 | problem_user | 일부 상품 장바구니 담기 및 제거 오작동 | 높음 | `test.fail()` 적용 |
| BUG-05 | problem_user | 상품 정렬 드롭다운 미작동 | 보통 | `test.fail()` 적용 |
| BUG-06 | problem_user | 상품 상세 페이지 이동 시 다른 상품 노출 | 높음 | `test.fail()` 적용 |
| BUG-07 | problem_user | 결제 화면 Last Name 입력 불가 및 덮어쓰기 | 높음 | `test.fail()` 적용 |
| BUG-08 | performance_glitch_user | 로그인 및 화면 이동 시 약 5초 이상 지연 발생 | 보통 | `test.info().annotations` 기록 |

### 4. 트러블슈팅 요약

* **`BUG-03` 렌더링 대기 누락**
  * **원인:** Firefox와 WebKit에서 `images.count()`가 이미지 렌더링 완료를 기다리지 않고 즉시 개수를 반환해 `0`으로 잡히면서 `test.fail()` 조건에서 예기치 않은 통과가 발생함.
  * **조치:** `await expect(images).toHaveCount(6)`으로 렌더링 완료를 대기한 뒤 `evaluateAll()`로 `src` 속성을 수집하도록 수정해 해결함.
* **`BUG-08` 환경별 지연 편차로 인한 CI 불안정성**
  * **원인:** 로컬 WebKit에서는 530ms로 기준인 3초 이내 통과했으나, GitHub Actions CI에서는 WebKit이 5,348ms~5,536ms로 지연되고 Chromium도 시도별로 통과와 5,362ms 지연이 엇갈려 실패와 불안정이 발생함.
  * **조치:** 비결정적 성능 지연 테스트에서 `test.fail()`을 제거하고, `test.info().annotations`로 실제 로그인 소요 시간을 리포트에 기록하도록 변경해 CI 안정성을 확보함.

</details>

---

## 실행 방법

```bash
# 1. 의존성 및 브라우저 설치
npm install
npx playwright install

# 2. 전체 테스트 실행 (Chromium, Firefox, WebKit)
npx playwright test

# 3. 특정 테스트 파일만 실행
npx playwright test tests/saucedemo-problem-user.spec.ts

# 4. HTML 리포트 확인
npx playwright show-report
```

## 향후 확장 계획

* **Track 2 — API 테스트 자동화:** 공개 API 또는 별도 백엔드 서버를 대상으로 Playwright `request` fixture 기반 CRUD 및 응답 검증 추가
* **비기능 테스트 확장:** 시각적 회귀 테스트(`toHaveScreenshot()`), 접근성 테스트(`@axe-core/playwright`) 등 검토
