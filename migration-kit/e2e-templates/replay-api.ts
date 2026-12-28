/*
 * TEMPLATE. Answers API requests from a recording, for applications without resettable test data.
 *
 * Playwright's own routeFromHAR needs exactly the same address as in the recording. Our two apps
 * run on different addresses and write their parameters in a different order, so this helper
 * compares only: method, path, parameters in alphabetical order, and the data sent.
 *
 * Record once, on the OLD app:
 *   await page.routeFromHAR('recordings/orders.har', { url: /\/api\//, update: true, updateContent: 'embed' });
 * and close the browser window at the end of the test: that is when the file is written.
 *
 * A recording holds real answers, and may hold names, account numbers and sign-in tokens.
 * Record with invented test data only, and check the file before you commit it.
 */
import { readFileSync } from 'node:fs';
import type { Page, Request } from '@playwright/test';

interface RecordedCall {
  request: { method: string; url: string; postData?: { text: string } };
  response: {
    status: number;
    headers: { name: string; value: string }[];
    content: { text?: string; encoding?: string };
  };
}

export async function replayApi(page: Page, harFile: string, isApiCall: (url: URL) => boolean): Promise<void> {
  const har = JSON.parse(readFileSync(harFile, 'utf8')) as { log: { entries: RecordedCall[] } };

  // The same request can be recorded several times with different answers, for example before and
  // after a save. They are given in the order of the recording; the last one is repeated.
  const answers = new Map<string, RecordedCall['response'][]>();
  for (const { request, response } of har.log.entries) {
    const key = describe(request.method, request.url, request.postData?.text);
    answers.set(key, [...(answers.get(key) ?? []), response]);
  }

  await page.route(isApiCall, async (route) => {
    const key = describeRequest(route.request());
    const recorded = answers.get(key);
    if (!recorded) {
      console.log(`Not in the recording: ${key}`);   // the app asks for something the old app did not
      await route.abort();
      return;
    }
    const answer = recorded.length > 1 ? recorded.shift()! : recorded[0];
    await route.fulfill({
      status: answer.status,
      headers: headersToSend(answer),
      body: Buffer.from(answer.content.text ?? '', answer.content.encoding === 'base64' ? 'base64' : 'utf8'),
    });
  });
}

function describeRequest(request: Request): string {
  return describe(request.method(), request.url(), request.postData() ?? undefined);
}

function describe(method: string, address: string, sentData = ''): string {
  const url = new URL(address);
  url.searchParams.sort();
  return `${method} ${url.pathname}?${url.searchParams} ${sentData}`;
}

/** The recorded headers, except those about how the answer was packed for sending. */
function headersToSend(answer: RecordedCall['response']): Record<string, string> {
  const notNeeded = ['content-encoding', 'content-length', 'transfer-encoding'];
  const kept = answer.headers.filter((header) => !notNeeded.includes(header.name.toLowerCase()));
  return Object.fromEntries(kept.map((header) => [header.name, header.value]));
}
