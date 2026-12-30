// CI 실패 로그를 Gemini API로 요약해 GitHub Actions Step Summary에 남기는 스크립트
// 외부 패키지 없이 Node.js 내장 fetch와 fs만 사용한다.
import fs from 'node:fs';
import path from 'node:path';

const RESULTS_PATH = path.resolve(process.cwd(), 'test-results/results.json');
const MAX_ERROR_LENGTH = 1500;
const MAX_TESTS_IN_PROMPT = 10;
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const RETRYABLE_STATUSES = new Set([429, 500, 503]);
const RETRY_DELAYS_MS = [1000, 3000];
const MAX_ERROR_DETAIL_LENGTH = 500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(header) {
  if (!header) return null;
  const trimmed = String(header).trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) return Math.max(0, dateMs - Date.now());
  return null;
}

function extractErrorDetail(body) {
  let detail = '';
  try {
    detail = JSON.parse(body)?.error?.message || '';
  } catch {
    detail = '';
  }
  if (!detail) detail = stripAnsi(body).replace(/\s+/g, ' ').trim();
  return detail.slice(0, MAX_ERROR_DETAIL_LENGTH);
}

function stripAnsi(text) {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*m/g, '');
}

function walkSuites(suites, inheritedFile, inheritedTitles, failures) {
  for (const suite of suites ?? []) {
    const suiteFile = suite.file || inheritedFile;
    const isFileSuite =
      suite.title && suiteFile &&
      (suite.title === suiteFile || suite.title === path.basename(suiteFile));
    const titles = suite.title && !isFileSuite ? [...inheritedTitles, suite.title] : inheritedTitles;

    for (const spec of suite.specs ?? []) {
      const specFile = spec.file || suiteFile || '(파일 정보 없음)';
      const name = [...titles, spec.title].filter(Boolean).join(' › ');

      for (const test of spec.tests ?? []) {
        const results = test.results ?? [];
        const failedResult = [...results].reverse().find(
          (r) => r.status === 'failed' || r.status === 'timedOut',
        );
        const status = test.status;
        const isFailed =
          status === 'unexpected' ||
          status === 'failed' ||
          status === 'timedOut' ||
          Boolean(failedResult);
        if (!isFailed) continue;

        const rawError =
          failedResult?.error?.message ||
          results[results.length - 1]?.error?.message ||
          '';
        const errorMessage = stripAnsi(String(rawError)).trim().slice(0, MAX_ERROR_LENGTH);

        failures.push({
          name: name || spec.title || '(이름 없음)',
          project: test.projectName || '',
          file: specFile,
          line: spec.line ?? null,
          status: status || failedResult?.status || 'failed',
          error: errorMessage,
        });
      }
    }

    walkSuites(suite.suites, suiteFile, titles, failures);
  }
}

function extractFailures(report) {
  const failures = [];
  walkSuites(report?.suites, '', [], failures);
  return failures;
}

function buildPrompt(jobName, failures) {
  const listed = failures.slice(0, MAX_TESTS_IN_PROMPT).map((f, i) => {
    const location = f.line ? `${f.file}:${f.line}` : f.file;
    const project = f.project ? `[${f.project}] ` : '';
    return [
      `${i + 1}. ${project}${f.name}`,
      `   위치 : ${location}`,
      `   상태 : ${f.status}`,
      `   에러 : ${f.error || '(메시지 없음)'}`,
    ].join('\n');
  }).join('\n');

  return [
    'Playwright CI 작업이 실패했습니다. 아래 실패 정보만 보고 GitHub Actions Step Summary에 들어갈 간결한 한국어 요약을 만드세요.',
    '',
    '반드시 아래 3줄 형식만 출력하고, 다른 제목·목록·코드 블록은 넣지 마세요.',
    '- **원인 추정 :** (에러 메시지와 위치를 근거로 추정)',
    '- **확인할 파일 :** (아래에 나온 실제 파일 경로 위주로)',
    '- **다음 확인 :** (다음에 해 볼 확인 1~2가지)',
    '',
    '과장하지 말고 사실 위주로 짧게 쓰세요.',
    '',
    `작업 이름 : ${jobName}`,
    `실패 테스트 수 : ${failures.length}`,
    `실패 목록${failures.length > MAX_TESTS_IN_PROMPT ? ` (앞 ${MAX_TESTS_IN_PROMPT}건만 표시)` : ''} :`,
    listed,
  ].join('\n');
}

function writeSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${markdown}\n`, 'utf8');
    console.log('GitHub Step Summary에 AI 실패 요약을 기록했습니다.');
  } else {
    console.log(markdown);
  }
}

async function requestSummary(apiKey, model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const maxAttempts = RETRY_DELAYS_MS.length + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      const detail = extractErrorDetail(body);
      const retryable = RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts;
      if (!retryable) {
        throw new Error(`Gemini API 호출 실패 (HTTP ${response.status})${detail ? ` : ${detail}` : ''}`);
      }
      const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after'));
      const waitMs = retryAfterMs ?? RETRY_DELAYS_MS[attempt - 1];
      console.warn(`Gemini API 일시 오류 (HTTP ${response.status}), ${waitMs}ms 후 재시도합니다 (${attempt}/${maxAttempts}).`);
      await sleep(waitMs);
      continue;
    }

    const data = await response.json();
    const candidate = data?.candidates?.[0];
    const text = (candidate?.content?.parts ?? [])
      .filter((part) => !part.thought && typeof part.text === 'string')
      .map((part) => part.text)
      .join('')
      .trim();

    if (!text) {
      const reason = candidate?.finishReason || data?.promptFeedback?.blockReason || '응답 본문 없음';
      throw new Error(`Gemini 응답이 비어 있음 (${reason})`);
    }
    return text;
  }
}

async function main() {
  const jobName = process.env.JOB_NAME || 'Playwright';
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('GEMINI_API_KEY가 없어 AI 실패 요약을 건너뜁니다.');
    return;
  }

  if (!fs.existsSync(RESULTS_PATH)) {
    console.warn(`결과 파일을 찾을 수 없습니다 : ${RESULTS_PATH}`);
    writeSummary(
      `### AI 실패 요약 (${jobName})\n\n> \`test-results/results.json\` 파일을 찾을 수 없어 AI 요약을 건너뜁니다. Actions 로그와 HTML 리포트를 확인해 주세요.`,
    );
    return;
  }

  let report;
  try {
    report = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'));
  } catch (error) {
    console.warn(`결과 파일을 읽지 못했습니다 : ${error.message}`);
    writeSummary(
      `### AI 실패 요약 (${jobName})\n\n> \`test-results/results.json\` 파싱에 실패해 AI 요약을 건너뜁니다. Actions 로그를 확인해 주세요.`,
    );
    return;
  }

  const failures = extractFailures(report);
  if (failures.length === 0) {
    console.log('실패한 테스트가 없어 요약을 건너뜁니다.');
    return;
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  let summaryText;
  try {
    summaryText = await requestSummary(apiKey, model, buildPrompt(jobName, failures));
  } catch (error) {
    console.warn(`AI 요약 생성 실패 : ${error.message}`);
    summaryText =
      `> AI 요약을 만들지 못했습니다. 실패 테스트 ${failures.length}건은 Actions 로그와 HTML 리포트에서 확인해 주세요.\n>\n> 사유 : ${error.message}`;
  }

  writeSummary(`### AI 실패 요약 (${jobName}, 실패 ${failures.length}건)\n\n${summaryText}`);
}

main().catch((error) => {
  console.error(`실패 요약 스크립트 오류 : ${error?.message || error}`);
});
