import { test, expect } from '@playwright/test';

// [임시] Gemini API 실패 요약 스크립트 검증용 의도적 실패 테스트입니다.
// test/verify-gemini-summary 브랜치에서만 사용하며 main에는 머지하지 않습니다.
test('[임시] Gemini 실패 요약 확인용 의도적 실패', async () => {
  expect(200).toBe(404);
});
