import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

type AxeFixtures = {
  scanA11y: () => Promise<void>;
};

// 접근성 검사, 결과 첨부, 요약 기록 공통 fixture
export const test = base.extend<AxeFixtures>({
  scanA11y: async ({ page }, use, testInfo) => {
    await use(async () => {
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

      await testInfo.attach('accessibility-scan-results', {
        body: JSON.stringify(results, null, 2),
        contentType: 'application/json',
      });

      const summary = results.violations
        .map((v) => `${v.id} (${v.impact}, ${v.nodes.length}건)`)
        .join(', ');

      testInfo.annotations.push({
        type: `접근성 위반 ${results.violations.length}개 규칙`,
        description: summary || '검출된 위반 없음',
      });
    });
  },
});

export { expect };
