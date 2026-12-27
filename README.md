# Playwright QA 자동화 테스트 기록 모음

Playwright, TypeScript 기반 테스트 자동화 코드, 결함 재현 내역, CI 환경 트러블슈팅 기록 저장소

## 트랙 현황

| 트랙 | 대상 서비스 | 테스트 유형 | 적용 내용 | 상태 |
| :--- | :--- | :--- | :--- | :--- |
| Track 1 | SauceDemo https://www.saucedemo.com/ | UI E2E · 결함 추적 | POM, `test.fail()`, Annotation 기록, 크로스브라우저 CI | 완료 |
| Track 2 | 미정 | API 자동화 | `request` fixture 기반 CRUD 및 응답 검증 | 예정 |

## 기술 스택 및 환경

* **테스트 프레임워크:** Playwright
* **언어:** TypeScript
* **설계 패턴:** POM
* **CI:** GitHub Actions `.github/workflows/playwright.yml`
* **대상 브라우저:** Chromium, Firefox, WebKit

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
└── README.md
```

---

<details>
<summary><strong>Track 1 — SauceDemo E2E 자동화 및 결함 추적</strong></summary>

### 1. 테스트 범위

* **정상 시나리오:** `standard_user` 계정의 로그인, 상품 정렬, 장바구니 담기 및 배지 확인, 결제 완료 흐름, 필수값 누락 에러 검증
* **결함 격리 검증:** 결제 정보 3개 필드 중 한 필드씩만 공백을 입력하는 `TC-11-1` ~ `TC-11-3` 파라미터화 테스트
* **결함 계정 테스트:** `problem_user`, `performance_glitch_user` 계정의 이상 현상 재현 및 추적

### 2. 적용 방식

* **알려진 결함 추적:** 재현이 일관된 결함에 `test.fail()` 기대 실패 처리 적용
* **비결정적 성능 지연 기록:** 환경별 소요 시간이 달라지는 지연 결함은 `test.fail()` 제외, `test.info().annotations`로 실제 응답 시간 기록
* **POM 적용:** 페이지별 선택자와 동작 메서드를 `pages/` 클래스로 분리해 `tests/` 시나리오와 역할 구분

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

* **`BUG-03` 렌더링 대기 누락**
  * **원인:** Firefox, WebKit에서 `images.count()`가 렌더링 완료 전 즉시 `0`을 반환해 `test.fail()` 조건에서 예기치 않은 통과 발생
  * **조치:** `await expect(images).toHaveCount(6)`으로 대기 후 `evaluateAll()`로 `src` 속성 수집
* **`BUG-08` 환경별 지연 편차로 인한 CI 불안정성**
  * **원인:** 로컬 WebKit은 530ms로 3초 기준 이내 통과, GitHub Actions CI에서는 WebKit 5,348ms~5,536ms 지연 및 Chromium 시도별 통과·5,362ms 지연 혼재로 실패 및 불안정 발생
  * **조치:** `test.fail()` 제거, `test.info().annotations`로 실제 로그인 소요 시간 기록

</details>

---

## 실행 방법

```bash
# 의존성 및 브라우저 설치
npm install
npx playwright install

# 전체 테스트 실행
npx playwright test

# 특정 테스트 파일 실행
npx playwright test tests/saucedemo-problem-user.spec.ts

# HTML 리포트 확인
npx playwright show-report
```

## 추후 계획

* **Track 2:** 공개 API 또는 별도 백엔드 서버 대상 `request` fixture 기반 CRUD 및 응답 검증 추가
* **비기능 테스트:** 시각적 회귀 테스트, 접근성 테스트 검토
