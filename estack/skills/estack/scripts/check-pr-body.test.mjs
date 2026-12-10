import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkBranch, checkPrBody, checkTitle } from './check-pr-body.mjs';

const script = fileURLToPath(new URL('./check-pr-body.mjs', import.meta.url));
const template = ['./pr-template.md', '../references/pr-template.md']
  .map(candidate => fileURLToPath(new URL(candidate, import.meta.url)))
  .find(existsSync);
const example = readFileSync(template, 'utf8').match(/### Example\n\n~~~markdown\n([\s\S]*?)\n~~~/)[1];

const errorsFor = (body, pattern) => {
  const errors = checkPrBody(body);
  assert.ok(errors.some(error => pattern.test(error)), `expected ${pattern} in ${JSON.stringify(errors)}`);
};

test('the template example passes', () => {
  assert.deepEqual(checkPrBody(example), []);
});

test('the CLI reads a file or stdin and sets the exit code', () => {
  assert.equal(spawnSync('node', [script], { input: example }).status, 0);
  assert.equal(spawnSync('node', [script, '--title', 'fix: correct checkout total (AIR-123)', '--branch', 'fix/air-123-checkout-total'], { input: example }).status, 0);
  const bad = spawnSync('node', [script], { input: example.replace('## Evidence', '## Proof') });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr.toString(), /Evidence section is missing/);
});

test('Links section missing', () => errorsFor(example.replace(/## Links[\s\S]*?(?=## Summary)/, ''), /Links section is missing/));
test('Links section not first', () => errorsFor(`Intro line.\n\n${example}`, /Links section must come first/));
test('Links lines out of order', () => errorsFor(example.replace(/(Slack: .*)\n(Capy: .*)/, '$2\n$1'), /three lines labeled Linear, Slack, Capy/));
test('Links line dropped instead of none', () => errorsFor(example.replace(/Capy: none\n/, ''), /three lines labeled/));
test('Linear line without hyperlinked issue name', () => errorsFor(example.replace(/Linear: .*/, 'Linear: AIR-123'), /Linear must be/));
test('Summary over five sentences', () => errorsFor(example.replace('nothing else about pricing changes.', 'one. two. three. four.'), /Summary has 6 sentences/));
test('Summary counts e.g., decimals, and code without splitting', () => {
  const body = example.replace(/## Summary\n\n[\s\S]*?\n\n## Evidence/, '## Summary\n\none, e.g. a promo, costs 9.50 in `a.b`. two. three. four. five.\n\n## Evidence');
  assert.deepEqual(checkPrBody(body), []);
});
test('Evidence missing', () => errorsFor(example.replace('## Evidence', '## Proof'), /Evidence section is missing/));
test('Risk without a level emoji', () => errorsFor(example.replace('🟡 Medium.', 'Medium.'), /Risk must start with/));
test('Follow-ups missing', () => errorsFor(example.replace(/## Follow-ups\n\n.*\n/, ''), /Follow-ups section is missing/));
test('Verification missing', () => errorsFor(example.replace(/<details>[\s\S]*<\/details>/, ''), /Verification block is missing/));
test('Verification not in details', () => errorsFor(example.replace(/<details>\n<summary>Verification<\/summary>([\s\S]*)<\/details>/, '## Verification\n$1'), /Verification/));
test('Verification details left open', () => errorsFor(example.replace('<details>', '<details open>'), /must be closed/));
test('Verification not at the bottom', () => errorsFor(`${example}\n\nmore text`, /at the very bottom/));
test('SQL code block', () => errorsFor(example.replace('**After:**', '```sql\nselect 1;\n```\n\n**After:**'), /SQL code block/));
test('sections out of order', () => {
  const risk = example.match(/## Risk\n\n.*\n\n/)[0];
  errorsFor(example.replace(risk, '').replace('## Evidence', `${risk}## Evidence`), /out of order/);
});
test('unknown top-level section', () => errorsFor(example.replace('## Follow-ups', '## Design\n\nimages\n\n## Follow-ups'), /Unknown section "## Design"/));

test('titles', () => {
  assert.deepEqual(checkTitle('fix: correct checkout total (AIR-123)'), []);
  assert.deepEqual(checkTitle('feat: add retailer workflows (AIR-1, AIR-2)'), []);
  assert.deepEqual(checkTitle('tech: rename `PriceInput` props'), []);
  for (const bad of ['Feat: add filtering (AIR-1)', 'fix: Correct checkout total (AIR-123)', 'chore: bump deps (AIR-1)', 'fix: correct total. (AIR-1)', 'fix(AIR-1): correct total', 'fix: correct total (air-1)']) {
    assert.notDeepEqual(checkTitle(bad), [], bad);
  }
});

test('branches', () => {
  for (const good of ['fix/air-123-checkout-total', 'feat/retailer-filters', 'maintenance/air-9-bump-deps']) assert.deepEqual(checkBranch(good), [], good);
  for (const bad of ['fix/AIR-123-checkout-total', 'Fix/air-123-x', 'chore/air-1-x', 'claude/happy-otter', 'fix/air-123_checkout']) assert.notDeepEqual(checkBranch(bad), [], bad);
});
