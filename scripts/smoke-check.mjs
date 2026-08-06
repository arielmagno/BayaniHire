#!/usr/bin/env node
/**
 * Post-deploy smoke check. Run after EVERY hosting/functions deploy.
 *
 *   node scripts/smoke-check.mjs https://bayanihire.web.app [webhookUrl]
 *
 * It verifies the things a broken deploy actually breaks:
 *  - the app shell is served (200 + HTML + hashed asset reference)
 *  - index.html is not cached (otherwise users get stuck on the old bundle)
 *  - the security headers from firebase.json are present
 *  - the PayMongo webhook rejects unsigned POSTs (401) and GETs (405) — i.e. signature
 *    verification is live and the secret is wired
 *
 * Exits non-zero on the first hard failure so a deploy job stops loudly.
 */
const [, , baseUrlArg, webhookUrlArg] = process.argv;

if (!baseUrlArg) {
  console.error('usage: node scripts/smoke-check.mjs <baseUrl> [webhookUrl]');
  process.exit(2);
}

const baseUrl = baseUrlArg.replace(/\/$/, '');
const failures = [];
const notes = [];

const check = (ok, label) => {
  console.log(`${ok ? '✔' : '✖'} ${label}`);
  if (!ok) failures.push(label);
};

async function fetchWithTimeout(url, options = {}, timeoutMs = 15_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function checkHosting() {
  let res;
  try {
    res = await fetchWithTimeout(baseUrl);
  } catch (err) {
    check(false, `hosting reachable (${err instanceof Error ? err.message : 'network error'})`);
    return;
  }

  check(res.status === 200, `hosting returns 200 (got ${res.status})`);

  const html = await res.text();
  check(/<div id="root"/.test(html), 'app shell contains #root mount point');
  check(/\/assets\/[^"']+\.js/.test(html), 'index.html references a hashed asset bundle');
  check(!html.includes('FIREBASE EMULATOR'), 'no emulator banner in the deployed bundle');

  const cacheControl = res.headers.get('cache-control') ?? '';
  check(/no-cache|max-age=0/.test(cacheControl), `index.html is not cached (got "${cacheControl}")`);
  check(res.headers.get('x-frame-options') === 'DENY', 'X-Frame-Options: DENY');
  check(res.headers.get('x-content-type-options') === 'nosniff', 'X-Content-Type-Options: nosniff');
  check(
    (res.headers.get('strict-transport-security') ?? '').includes('max-age='),
    'Strict-Transport-Security present',
  );
}

async function checkWebhook(webhookUrl) {
  let unsigned;
  try {
    unsigned = await fetchWithTimeout(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: { id: 'smoke_test', attributes: { type: 'payment.paid' } } }),
    });
  } catch (err) {
    check(false, `webhook reachable (${err instanceof Error ? err.message : 'network error'})`);
    return;
  }

  // Until P0-4 is deployed the function does not exist (404). Allow that only when
  // explicitly acknowledged, so it can never be a silent pass after launch.
  if (unsigned.status === 404 && process.env.SMOKE_ALLOW_MISSING_WEBHOOK === '1') {
    notes.push('webhook not deployed yet (404) — allowed via SMOKE_ALLOW_MISSING_WEBHOOK=1 (P0-4)');
    return;
  }

  // 401 = signature verification ran and rejected us. Anything 2xx means the guard is gone.
  check(unsigned.status === 401, `webhook rejects unsigned POST with 401 (got ${unsigned.status})`);

  const getRes = await fetchWithTimeout(webhookUrl, { method: 'GET' });
  check(getRes.status === 405, `webhook rejects GET with 405 (got ${getRes.status})`);
}

await checkHosting();

if (webhookUrlArg) {
  await checkWebhook(webhookUrlArg);
} else {
  notes.push('webhook URL not provided — skipped PayMongo webhook checks');
}

for (const note of notes) console.log(`· ${note}`);

if (failures.length > 0) {
  console.error(`\n✖ Smoke check FAILED (${failures.length}):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  console.error('\nRoll back (see PRE_LAUNCH_CHECKLIST.md → Rollback).');
  process.exit(1);
}

console.log('\n✔ Smoke check passed.');
