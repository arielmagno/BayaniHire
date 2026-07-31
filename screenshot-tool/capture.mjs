/**
 * HireHero screen capture — Galaxy S25 Ultra.
 *
 * Uses a persistent Chromium profile so the Firebase session (stored in
 * IndexedDB, which storageState does not carry) survives between runs.
 *
 *   npm run login     → opens a real browser; you sign in yourself, once.
 *   npm run capture   → walks every screen and writes PNGs to ./shots
 *
 * Flags:
 *   --login           sign-in mode (headed, waits for you)
 *   --headed          watch the capture run
 *   --role=worker     capture only one role (worker | client)
 *   --url=<origin>    dev server origin (default http://localhost:3000)
 *   --out=<dir>       output directory (default ./shots)
 */

import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { mkdir, rm } from 'node:fs/promises';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(HERE, '.auth-profile');

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const getFlag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const LOGIN_MODE = hasFlag('login');
const BASE_URL = (getFlag('url', 'http://localhost:3000')).replace(/\/+$/, '');
const OUT_DIR = resolve(HERE, getFlag('out', 'shots'));
const ONLY_ROLE = getFlag('role', null);

/** Galaxy S25 Ultra: 412x915 CSS px, ~3.5x DPR (1440x3200 physical). */
const DEVICE = {
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 3.5,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) ' +
    'Chrome/131.0.0.0 Mobile Safari/537.36',
};

/**
 * Screens per role. `path` navigates directly via the app's real routes
 * (see src/lib/appRoutes.ts); `action` handles anything that needs a click.
 */
const WORKER_SCREENS = [
  { name: 'home', path: '/' },
  { name: 'jobs-listing', path: '/discover/jobs' },
  { name: 'browse-grid', path: '/discover' },
  { name: 'map', path: '/discover/map', settle: 3500 },
  { name: 'swipe', path: '/swipe' },
  { name: 'messages', path: '/messages' },
  { name: 'chat', path: '/messages', action: openFirstConversation },
  // /jobs is the hirer's postings list — worker work history is /past-jobs.
  { name: 'past-jobs', path: '/past-jobs' },
  { name: 'earnings', path: '/earnings' },
  { name: 'availability', path: '/settings/availability' },
  { name: 'profile', path: '/profile' },
];

const CLIENT_SCREENS = [
  { name: 'home', path: '/' },
  { name: 'services-listing', path: '/discover/jobs' },
  { name: 'browse-grid', path: '/discover' },
  { name: 'map', path: '/discover/map', settle: 3500 },
  { name: 'swipe', path: '/swipe' },
  { name: 'messages', path: '/messages' },
  { name: 'chat', path: '/messages', action: openFirstConversation },
  { name: 'post-job', path: '/jobs/new' },
  { name: 'my-jobs', path: '/jobs' },
  { name: 'profile', path: '/profile' },
];

async function launch({ headless }) {
  return chromium.launchPersistentContext(PROFILE_DIR, {
    headless,
    ...DEVICE,
    args: ['--hide-scrollbars'],
  });
}

/** The app tour and one-off coach marks cover the UI — clear them if present. */
async function dismissOverlays(page) {
  const candidates = [
    'Don\'t show again',
    'Skip tour',
    'Got it',
    'Maybe later',
  ];
  for (const label of candidates) {
    try {
      const btn = page.getByRole('button', { name: label, exact: false }).first();
      if (await btn.isVisible({ timeout: 400 })) {
        await btn.click({ timeout: 1500 });
        await page.waitForTimeout(350);
      }
    } catch {
      /* not present — fine */
    }
  }
}

/**
 * Open a conversation that actually renders. Some threads sit on "Loading
 * chat…" indefinitely, so try successive rows until the composer mounts.
 * Rows expose an accessible name ending in ", read" / ", unread".
 */
async function openFirstConversation(page, maxTries = 4) {
  const rowsFor = () =>
    page.getByRole('button', { name: /,\s*(read|unread)\s*$/i });

  const count = await rowsFor().count();
  if (count === 0) {
    console.warn('    ! no conversations in this role — skipping');
    return false;
  }

  for (let i = 0; i < Math.min(count, maxTries); i++) {
    if (i > 0) {
      await page.goto(`${BASE_URL}/messages`, { waitUntil: 'domcontentloaded' });
      await settle(page, 1000);
      await dismissOverlays(page);
    }

    const label = await rowsFor().nth(i).getAttribute('aria-label').catch(() => null);
    await rowsFor().nth(i).click({ timeout: 4000 }).catch(() => {});

    const loaded = await page
      .getByPlaceholder(/type a message/i)
      .first()
      .waitFor({ state: 'visible', timeout: 12000 })
      .then(() => true)
      .catch(() => false);

    if (loaded) {
      await page.waitForTimeout(1400); // let messages paint
      return true;
    }
    console.warn(`    · thread ${i + 1} stuck loading${label ? ` (${label})` : ''}, trying next`);
  }

  console.warn('    ! no conversation rendered — skipping');
  return false;
}

/**
 * Wait for the app to commit to one of two states. `isVisible()` returns
 * immediately rather than waiting, so polling it races the splash screen —
 * race two real `waitFor` calls instead.
 */
async function detectAuthState(page, timeout = 25000) {
  const signedIn = page
    .getByRole('button', { name: /^home$/i })
    .first()
    .waitFor({ state: 'visible', timeout })
    .then(() => 'signed-in');

  const signedOut = page
    .getByRole('button', { name: /^(sign in|browse without account)$/i })
    .first()
    .waitFor({ state: 'visible', timeout })
    .then(() => 'signed-out');

  try {
    return await Promise.any([signedIn, signedOut]);
  } catch {
    return 'unknown';
  }
}

async function settle(page, ms = 1200) {
  try {
    await page.waitForLoadState('networkidle', { timeout: 8000 });
  } catch {
    /* long-poll listeners keep the socket warm; fall through to the timer */
  }
  await page.waitForTimeout(ms);
}

async function currentRole(page) {
  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  await dismissOverlays(page);
  const clientTab = page.getByRole('tab', { name: /client/i }).first();
  const selected = await clientTab.getAttribute('aria-selected').catch(() => null);
  return selected === 'true' ? 'client' : 'worker';
}

async function switchRole(page, target) {
  const now = await currentRole(page);
  if (now === target) return;
  console.log(`  ↻ switching role → ${target}`);
  const label = target === 'client' ? /client/i : /worker/i;
  await page.getByRole('tab', { name: label }).first().click();
  await page.waitForTimeout(2600); // Firestore write + profile refresh
  await dismissOverlays(page);
}

async function captureRole(page, role, screens, counter) {
  console.log(`\n▶ ${role.toUpperCase()} POV`);
  await switchRole(page, role);

  for (const screen of screens) {
    const n = String(counter.n++).padStart(2, '0');
    const file = `${OUT_DIR}/${n}-${role}-${screen.name}.png`;

    await page.goto(`${BASE_URL}${screen.path}`, { waitUntil: 'domcontentloaded' });
    await settle(page, screen.settle ?? 1200);
    await dismissOverlays(page);

    if (screen.action) {
      const ok = await screen.action(page);
      if (ok === false) {
        counter.n--;
        continue;
      }
      await dismissOverlays(page);
    }

    await page.screenshot({ path: file });
    console.log(`  ✓ ${n}-${role}-${screen.name}.png`);
  }
}

/**
 * Sign-in mode. Detects the signed-in state by polling rather than waiting on
 * stdin, so it works when launched without an interactive terminal.
 */
async function runLogin() {
  const WINDOW_MIN = Number(getFlag('wait', '30'));
  console.log(
    '\nOpening a browser window.\n' +
      'Sign in to HireHero yourself. This closes on its own once you are in —\n' +
      `nothing to press. Waiting up to ${WINDOW_MIN} minutes.\n`,
  );

  const ctx = await launch({ headless: false });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });

  const deadline = Date.now() + WINDOW_MIN * 60_000;
  let signedIn = false;

  while (Date.now() < deadline) {
    if (ctx.pages().length === 0) {
      console.error('\n✗ Browser was closed before sign-in completed.\n');
      break;
    }
    const state = await detectAuthState(page, 4000);
    if (state === 'signed-in') {
      signedIn = true;
      break;
    }
  }

  if (!signedIn) {
    if (ctx.pages().length > 0) {
      console.error('\n✗ Timed out waiting for sign-in. Re-run when ready.\n');
      await ctx.close();
    }
    process.exitCode = 1;
    return;
  }

  console.log('✓ Signed in. Flushing session to disk…');
  await page.waitForTimeout(3000); // let Firebase commit its IndexedDB write
  await ctx.close();
  console.log(`\n✓ Session saved to ${PROFILE_DIR}`);
  console.log('Now run:  npm run capture\n');
}

async function runCapture() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const ctx = await launch({ headless: !hasFlag('headed') });
  const page = ctx.pages()[0] ?? (await ctx.newPage());

  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  const authState = await detectAuthState(page);

  if (authState !== 'signed-in') {
    console.error(
      authState === 'signed-out'
        ? '\n✗ Not signed in. Run `npm run login` first, sign in yourself, then retry.\n'
        : '\n✗ Could not tell whether the app is signed in (never settled).\n' +
          '  Re-run with --headed to watch what happens.\n',
    );
    await ctx.close();
    process.exitCode = 1;
    return;
  }

  await settle(page, 1200);
  await dismissOverlays(page);

  const counter = { n: 1 };
  const roles = ONLY_ROLE ? [ONLY_ROLE] : ['worker', 'client'];
  for (const role of roles) {
    await captureRole(
      page,
      role,
      role === 'worker' ? WORKER_SCREENS : CLIENT_SCREENS,
      counter,
    );
  }

  await ctx.close();
  console.log(`\n✓ Done — ${counter.n - 1} screens in ${OUT_DIR}\n`);
}

const target = LOGIN_MODE ? runLogin : runCapture;
target().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
