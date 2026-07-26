import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const sourceRoot = path.join(root, 'src');
const componentRoot = path.join(sourceRoot, 'components');
const screensRoot = path.join(componentRoot, 'screens');
const extensions = new Set(['.ts', '.tsx', '.css']);
const excluded = new Set([
  path.join(sourceRoot, 'components/ui/Logo.tsx'),
  path.join(sourceRoot, 'styles/tokens.css'),
]);

const rawHex = /#[0-9a-fA-F]{3,8}\b/g;
const genericPalette =
  /\b(?:bg|text|border|ring|from|via|to)-(?:gray|slate|zinc|neutral|stone|blue|indigo|violet|purple|pink|rose|emerald|green|teal|cyan|sky|orange|amber|yellow|red)-[0-9]{2,3}\b/g;
const rasterLogo =
  /(?:hirehero-mark[^'"]*\.png|HIREHERO_MARK_SRC|hirehero-lockup-official-hd\.png)/g;
/** Pictographic emoji only (SMP). Dingbats like ★ ✓ ✦ are allowed as typography. */
const emojiChrome = /[\u{1F300}-\u{1FAFF}]/gu;

const presenceRequired = [
  'SplashScreen.tsx',
  'OnboardingCarousel.tsx',
  'OnboardingPurpose.tsx',
  'OnboardingLocation.tsx',
  'OnboardingSkills.tsx',
  'AuthModal.tsx',
  'RoleSelectionScreen.tsx',
  'HomeDashboard.tsx',
  'CardStackView.v2.tsx',
  'GridMapView.v2.tsx',
  'MatchesList.v2.tsx',
  'ChatInterface.v2.tsx',
  'UnifiedProfile.tsx',
  'PostJobScreen.v2.tsx',
  'BookingScreen.tsx',
  'EmptyState.tsx',
  'SettingsScreen.tsx',
  'EarningsScreen.tsx',
  'VerificationFlow.tsx',
  'QRCheckin.tsx',
  'PricingPage.tsx',
  'AllJobsScreen.tsx',
  'JobDetailScreen.v2.tsx',
  'SkillOfferingWizardScreen.v2.tsx',
  'ServiceOfferingDetailScreen.tsx',
  'BottomNavigation.v2.tsx',
];

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) return collectFiles(target);
      return extensions.has(path.extname(entry.name)) ? [target] : [];
    }),
  );
  return files.flat();
}

function shouldSkipLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return true;
  if (/\bconsole\.(log|warn|error|debug|info)\b/.test(trimmed)) return true;
  return false;
}

const violations = [];
const filesToAudit = [
  ...(await collectFiles(componentRoot)),
  path.join(sourceRoot, 'App.tsx'),
  path.join(sourceRoot, 'main.tsx'),
  path.join(sourceRoot, 'index.css'),
];

for (const file of filesToAudit) {
  if (excluded.has(file)) continue;
  const source = await readFile(file, 'utf8');
  const lines = source.split('\n');
  lines.forEach((line, index) => {
    if (shouldSkipLine(line)) return;
    const matches = [
      ...line.matchAll(rawHex),
      ...line.matchAll(genericPalette),
      ...line.matchAll(rasterLogo),
      ...line.matchAll(emojiChrome),
    ];
    for (const match of matches) {
      violations.push(`${path.relative(root, file)}:${index + 1} ${match[0]}`);
    }
  });
}

for (const name of presenceRequired) {
  const file = path.join(screensRoot, name);
  try {
    const source = await readFile(file, 'utf8');
    if (!source.includes('data-presence')) {
      violations.push(`src/components/screens/${name}:1 missing data-presence on screen root`);
    }
  } catch {
    violations.push(`src/components/screens/${name}:1 required screen file missing`);
  }
}

if (violations.length > 0) {
  console.error('HireHero brand-system violations:');
  console.error(violations.join('\n'));
  process.exitCode = 1;
} else {
  console.log('HireHero brand-system check passed.');
}
