# AGENTS.md

이 저장소의 테스트 코드와 문서를 작성·수정할 때 AI 도구가 따르는 기준입니다.

## 프로젝트 구조

- `tests/` + `pages/` : SauceDemo UI E2E 테스트. 페이지 클래스를 `pages/`로 분리하고 Chromium, Firefox, WebKit 3개 브라우저에서 실행한다.
- `tests-api/` : Restful-Booker API 테스트. 토큰 발급과 예약 생성은 `tests-api/helpers/bookingHelper.ts`에 모아 두었다.
- `tests-a11y/` : SauceDemo 접근성 테스트. `@axe-core/playwright` 기반이며 `a11y` 프로젝트에서 Chromium으로만 실행한다. 공통 스캔 로직은 `tests-a11y/helpers/axeFixture.ts`에 있다.
- `.github/workflows/playwright.yml` : `api-test`, `ui-test`, `a11y-test` 3개 Job으로 나뉘어 있다.

## AI 작업 규칙

- AI가 제안한 테스트 시나리오와 코드는 그대로 커밋하지 않고, 누락된 예외 케이스와 검증 범위를 먼저 확인한다.
- 환경별 지연 편차가 있는 비결정적 결함에는 `test.fail()` 대신 `test.info().annotations`를 사용한다.
- 반복되는 인증, 데이터 생성, 접근성 스캔 로직은 테스트 파일에 중복 작성하지 않고 `helpers/`로 분리한다.
- 정상 흐름만 작성하지 않고 실패·예외 케이스(`403`, `404` 등)를 함께 검토한다.
- 직접 수정할 수 없는 외부 사이트의 접근성 검사는 기록형(`testInfo.attach` + Annotations)을 사용한다.
- 코드 수정 후에는 변경 범위에 맞는 프로젝트(`--project=api`, `--project=a11y` 등)를 로컬에서 먼저 실행해 확인한다.

## 커밋·검증 순서

1. 변경 이유와 검증 범위 정리
2. 로컬 실행 통과 확인
3. `git push` 후 GitHub Actions 3개 Job 결과 확인
4. 시행착오와 결과를 QA 작업 일지에 기록
