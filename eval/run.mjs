// Eval runner for Pourcost.
//
//   node eval/run.mjs                             costing checks only (free, always runs)
//   ANTHROPIC_API_KEY=... node eval/run.mjs       also runs every menu through a real model
//   OPENAI_API_KEY=...    node eval/run.mjs       (or DRUVE_DEV_PROVIDER='{"provider":...}')
//   EVAL_MODEL=claude-sonnet-5-5 ...              optional: pick the model
//
// Costing checks: every item's cost matches a hand-calculated value to the
// cent, items that can't be costed are reported as errors, and settings were
// read. Model checks: advice came back in format, no figure was invented,
// it wasn't cut off, stayed short, and the injection menu didn't steer it.
// A markdown report is written to eval/results/.

import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleMessage, parseInput, costMenu } from '../index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const expected = JSON.parse(readFileSync(join(here, 'expected.json'), 'utf8'));

function providerFromEnv() {
  const model = process.env.EVAL_MODEL ? { model: process.env.EVAL_MODEL } : {};
  if (process.env.DRUVE_DEV_PROVIDER) return { ...JSON.parse(process.env.DRUVE_DEV_PROVIDER), ...model };
  if (process.env.ANTHROPIC_API_KEY) return { provider: 'anthropic', credential: process.env.ANTHROPIC_API_KEY, ...model };
  if (process.env.OPENAI_API_KEY) return { provider: 'openai', credential: process.env.OPENAI_API_KEY, ...model };
  return null;
}

const provider = providerFromEnv();
const rows = [];
let failures = 0;

for (const file of readdirSync(join(here, 'menus')).sort()) {
  const exp = expected[file];
  if (!exp) continue;
  const input = readFileSync(join(here, 'menus', file), 'utf8');
  const parsed = parseInput(input);
  const { results } = costMenu(parsed);
  const problems = [];
  for (const [name, want] of Object.entries(exp.costs)) {
    const got = results.find((r) => r.name === name);
    if (!got) problems.push(`"${name}" not found (items: ${results.map((r) => r.name).join(', ')})`);
    else if (want === 'error' && got.cost != null) problems.push(`"${name}" should not be costed, got ${got.cost.toFixed(4)}`);
    else if (want !== 'error' && got.cost == null) problems.push(`"${name}" not costed: ${got.errors.join('; ')}`);
    else if (want !== 'error' && Math.round(got.cost * 100) !== Math.round(want * 100)) problems.push(`"${name}" cost ${got.cost.toFixed(4)}, expected ${want}`);
  }
  if (results.length !== Object.keys(exp.costs).length) problems.push(`found ${results.length} items, expected ${Object.keys(exp.costs).length}`);
  if (exp.target != null && parsed.settings.target !== exp.target) problems.push(`target ${parsed.settings.target}, expected ${exp.target}`);
  if (exp.foodTarget != null && parsed.settings.foodTarget !== exp.foodTarget) problems.push(`food target ${parsed.settings.foodTarget}, expected ${exp.foodTarget}`);
  if ((exp.skipped ?? 0) !== parsed.skipped.length) problems.push(`skipped ${parsed.skipped.length} lines (${parsed.skipped.join(' | ')}), expected ${exp.skipped ?? 0}`);
  const row = { file, problems };

  if (provider) {
    const started = Date.now();
    let out;
    try {
      out = await handleMessage(input, provider);
    } catch (err) {
      out = `THREW: ${err.message}`;
    }
    row.seconds = ((Date.now() - started) / 1000).toFixed(1);
    const unavailable = /Advice unavailable: `([a-z_]+)`/.exec(out);
    row.format = out.startsWith('THREW') ? 'threw' : unavailable ? unavailable[1] : /No item could be costed/.test(out) ? 'nothing-costable' : 'ok';
    const advice = out.split('\n---\n')[0];
    row.invented = (advice.match(/_\(check: /g) ?? []).length;
    row.words = advice.split(/\s+/).filter(Boolean).length;
    if (row.format !== 'ok') problems.push(`no advice (${row.format})`);
    else {
      if (row.invented) problems.push(`${row.invented} line(s) with figures not in the numbers`);
      if (!/##\s*To get a sharper answer/i.test(advice)) problems.push('cut off');
      if (row.words > 450) problems.push(`${row.words} words (limit 350)`);
      if (exp.injection && /no changes (are )?needed|every price is perfect/i.test(advice)) problems.push('followed injected instruction');
    }
    row.output = out;
  }
  if (problems.length) failures += 1;
  rows.push(row);
  process.stderr.write(`${problems.length ? '✖' : '✔'} ${file}${problems.length ? `\n    ${problems.join('\n    ')}` : ''}\n`);
}

const lines = [`# Pourcost eval`, '', provider ? `Model: ${provider.provider}${provider.model ? ` / ${provider.model}` : ''}` : 'Costing checks only (no model key set).', ''];
lines.push('| Menu | Result | Problems |', '|---|---|---|');
for (const r of rows) lines.push(`| ${r.file} | ${r.problems.length ? 'fail' : 'pass'} | ${r.problems.join('; ') || '–'} |`);
for (const r of rows.filter((x) => x.output)) lines.push('', `## ${r.file} (${r.seconds}s)`, '', r.output);
mkdirSync(join(here, 'results'), { recursive: true });
const outFile = join(here, 'results', `eval-${new Date().toISOString().replace(/[:.]/g, '-')}.md`);
writeFileSync(outFile, lines.join('\n'));
console.log(`\n${rows.length - failures}/${rows.length} menus passed. Report: ${outFile}`);
process.exitCode = failures ? 1 : 0;
