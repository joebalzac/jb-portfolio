#!/usr/bin/env node
/**
 * Token lint.
 *
 * Fails the build when a class reaches past the tokens for a raw value — an
 * arbitrary `text-[13px]`, a hex colour, or Tailwind's own palette. Values
 * belong in the `@theme` block in index.css; utilities name them.
 *
 * Existing raw values are frozen in ds-tokens-baseline.json. A file may lose
 * them but never gain them, so the debt only goes down.
 *
 *   npm run ds:tokens                   check (runs before every build)
 *   npm run ds:tokens -- --update       re-freeze the baseline after paying debt down
 *   npm run ds:tokens -- --all          list every raw value, baseline included
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SRC = join(ROOT, 'src');
const BASELINE = join(ROOT, 'scripts', 'ds-tokens-baseline.json');

/**
 * Arbitrary values that size or place a layout, not style it. These have no
 * token to reach for — a grid track or a measure is a one-off by nature.
 */
const LAYOUT = new Set([
  'w', 'h', 'size', 'min-w', 'min-h', 'max-w', 'max-h',
  'grid-cols', 'grid-rows', 'col', 'row', 'col-span', 'row-span', 'order',
  'top', 'left', 'right', 'bottom', 'inset', 'inset-x', 'inset-y',
  'translate-x', 'translate-y', 'scale', 'rotate', 'origin',
  'aspect', 'z', 'basis', 'flex', 'content', 'transition', 'will-change',
]);

const PALETTE =
  /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border(?:-[xytrbl])?|ring|outline|fill|stroke|from|via|to|divide|caret|decoration|placeholder)-(white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?:\/\d+)?(?![\w-])/g;
const ARBITRARY = /(?<![\w-])(-?[a-z][a-z0-9-]*?)-\[([^\]\s]+)\]/g;

/** `@theme` values, so a raw value that already has a token names it. */
function themeTokens() {
  const css = readFileSync(join(SRC, 'index.css'), 'utf8');
  const theme = css.slice(css.indexOf('@theme'));
  const byValue = new Map();
  for (const [, ns, name, value] of theme.matchAll(
    /--(color|text|radius|shadow|spacing|leading|tracking|ease|breakpoint)-([\w-]+):\s*([^;]+);/g,
  )) {
    const key = normalize(value);
    if (!byValue.has(key)) byValue.set(key, []);
    byValue.get(key).push({ ns, name });
  }
  return byValue;
}

function normalize(value) {
  const v = value.trim().toLowerCase().replace(/_/g, ' ');
  const rem = v.match(/^([\d.]+)rem$/);
  if (rem) return `${parseFloat(rem[1]) * 16}px`;
  return v;
}

/** Which utility prefixes a theme namespace feeds. */
const NS_PREFIX = {
  color: ['bg', 'text', 'border', 'ring', 'outline', 'fill', 'stroke', 'from', 'via', 'to'],
  text: ['text'],
  radius: ['rounded'],
  shadow: ['shadow'],
  spacing: ['p', 'px', 'py', 'pt', 'pb', 'pl', 'pr', 'm', 'mx', 'my', 'mt', 'mb', 'ml', 'mr', 'gap', 'gap-x', 'gap-y', 'space-x', 'space-y'],
  leading: ['leading'],
  tracking: ['tracking'],
  ease: ['ease'],
  breakpoint: ['min', 'max'],
};

function suggest(tokens, prefix, value) {
  const hits = tokens.get(normalize(value)) ?? [];
  const hit = hits.find(({ ns }) => NS_PREFIX[ns]?.includes(prefix.replace(/^-/, '')));
  if (!hit) return null;
  if (hit.ns === 'breakpoint') return `${prefix === 'max' ? 'max-' : ''}${hit.name}:`;
  return `${prefix}-${hit.name}`;
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.(tsx?|jsx?)$/.test(full)) files.push(full);
  }
  return files;
}

function lint(src, tokens) {
  const found = [];
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(ARBITRARY)) {
      const [raw, prefix, value] = m;
      if (LAYOUT.has(prefix.replace(/^-/, ''))) continue;
      found.push({ line: i + 1, raw, fix: suggest(tokens, prefix, value) });
    }
    for (const m of line.matchAll(PALETTE)) {
      found.push({ line: i + 1, raw: m[0], fix: null });
    }
  });
  return found;
}

const tokens = themeTokens();
const results = new Map();
for (const file of walk(SRC)) {
  const found = lint(readFileSync(file, 'utf8'), tokens);
  if (found.length) results.set(relative(ROOT, file), found);
}

if (process.argv.includes('--update')) {
  const frozen = Object.fromEntries(
    [...results].sort(([a], [b]) => a.localeCompare(b)).map(([f, found]) => [f, found.length]),
  );
  writeFileSync(BASELINE, `${JSON.stringify(frozen, null, 2)}\n`);
  const total = Object.values(frozen).reduce((a, b) => a + b, 0);
  console.log(`Froze ${total} raw values across ${results.size} files.`);
  process.exit(0);
}

let baseline = {};
try {
  baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));
} catch {
  /* No baseline yet: every raw value is new. */
}

const showAll = process.argv.includes('--all');
const failures = [];
let paidDown = 0;

for (const [file, found] of results) {
  const allowed = baseline[file] ?? 0;
  if (found.length > allowed) failures.push({ file, found, allowed });
  else paidDown += allowed - found.length;
}
for (const [file, allowed] of Object.entries(baseline)) {
  if (!results.has(file)) paidDown += allowed;
}

const print = (file, found) => {
  for (const { line, raw, fix } of found) {
    /* A matching value is a hint, not a fix: the token must also mean the
       right thing here. */
    console.log(`  ${file}:${line}  ${raw}${fix ? `  (same value as ${fix})` : ''}`);
  }
};

if (showAll) {
  console.log('\nRaw values in source');
  for (const [file, found] of results) print(file, found);
}

if (failures.length) {
  console.error('\nToken lint: raw values added outside the tokens.');
  console.error('Use a token from the @theme block in src/index.css, or add one there.\n');
  for (const { file, found, allowed } of failures) {
    console.error(`${file}  ${found.length} raw values (baseline ${allowed})`);
    print(file, found);
  }
  console.error('');
  process.exit(1);
}

if (paidDown > 0) {
  console.log(
    `Token lint: ${paidDown} raw values paid down. Run \`npm run ds:tokens -- --update\` to lock it in.`,
  );
} else {
  console.log('Token lint: no new raw values.');
}
