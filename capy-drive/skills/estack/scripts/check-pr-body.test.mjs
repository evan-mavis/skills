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

const withDiagram = (body, content) => body.replace(/### How it works\n\n[\s\S]*?\n\n(?=## Follow-ups)/, `### How it works\n\n${content}\n\n`);

const risk = example.match(/## Risk\n\n.*\n\n/)[0];

test('Links missing', () => errorsFor(example.replace(/## Links[\s\S]*?(?=## Summary)/, ''), /Links section is missing/));
test('Links not first', () => {
  errorsFor(`Intro line.\n\n${example}`, /Links section must come first/);
  const summary = example.match(/## Summary\n\n.*\n\n/)[0];
  errorsFor(summary + example.replace(summary, ''), /Links section must come first/);
});
test('Links pass without blank lines between them', () => {
  assert.deepEqual(checkPrBody(example.replace(/\n\n(?=(?:Linear|Slack|Capy):)/g, '\n')), []);
});
test('Links lines out of order', () => errorsFor(example.replace(/(Slack: .*)\n\n(Capy: .*)/, '$2\n\n$1'), /three lines labeled Linear, Slack, Capy/));
test('Links line dropped instead of none', () => errorsFor(example.replace(/Capy: none\n/, ''), /three lines labeled/));
test('Linear line without hyperlinked issue name', () => errorsFor(example.replace(/Linear: .*/, 'Linear: AIR-123'), /Linear must be/));
test('Risk missing', () => errorsFor(example.replace(risk, ''), /Risk section is missing/));
test('Risk without a level emoji', () => errorsFor(example.replace('🟡 Medium.', 'Medium.'), /Risk must start with 🟢 Low, 🟡 Medium, or 🔴 High/));
test('Risk out of order', () => {
  const moved = example.replace(risk, '').replace(/## Follow-ups\n\n.*\n\n/, match => `${match}${risk}`);
  errorsFor(moved, /out of order/);
  errorsFor(example.replace(risk, '').replace('## Summary', `${risk}## Summary`), /out of order/);
});
test('old At a glance section', () => {
  const old = example.replace(risk, '').replace(/## Links\n\n/, `## At a glance\n\n${risk.replace('## Risk\n\n', '')}`);
  errorsFor(old, /Unknown section "## At a glance"/);
  errorsFor(old, /Links section is missing/);
  errorsFor(old, /Risk section is missing/);
});
test('Summary over five sentences', () => errorsFor(example.replace('nothing else about pricing changes.', 'one. two. three. four.'), /Summary has 6 sentences/));
test('Summary counts e.g., decimals, and code without splitting', () => {
  const body = example.replace(/## Summary\n\n[\s\S]*?\n\n## Risk/, '## Summary\n\none, e.g. a promo, costs 9.50 in `a.b`. two. three. four. five.\n\n## Risk');
  assert.deepEqual(checkPrBody(body), []);
});
test('Evidence missing', () => errorsFor(example.replace('## Evidence', '## Proof'), /Evidence section is missing/));
test('Evidence before and after table with How it works as mermaid passes', () => {
  assert.match(example, /\| Before \| After \|/);
  assert.match(example, /### How it works\n\n```mermaid\n/);
  assert.deepEqual(checkPrBody(example), []);
});
test('How it works as none passes', () => assert.deepEqual(checkPrBody(withDiagram(example, 'none')), []));
test('How it works after a Design subsection passes', () => {
  assert.deepEqual(checkPrBody(example.replace('### How it works', '### Design\n\nsign-off images\n\n### How it works')), []);
});
test('How it works before Design', () => errorsFor(example.replace(/\n\n## Follow-ups/, '\n\n### Design\n\nsign-off images\n\n## Follow-ups'), /"### Design" goes before "### How it works"/));
test('How it works missing', () => errorsFor(withDiagram(example, 'none').replace('### How it works\n\nnone\n\n', ''), /Evidence needs a "### How it works" subsection/));
test('How it works holding neither mermaid nor none', () => {
  errorsFor(withDiagram(example, 'the quote now adds shipping after the discount.'), /must hold a mermaid diagram or "none"/);
  errorsFor(withDiagram(example, '```text\nquote -> discount -> shipping\n```'), /must hold a mermaid diagram or "none"/);
  errorsFor(withDiagram(example, '```mermaid\n```'), /must hold a mermaid diagram or "none"/);
});
test('How it works heading inside a code fence does not count', () => {
  errorsFor(withDiagram(example, 'none').replace('### How it works\n\nnone', '```markdown\n### How it works\n\nnone\n```'), /Evidence needs a "### How it works" subsection/);
});
test('Follow-ups missing', () => errorsFor(example.replace(/## Follow-ups\n\n.*\n/, ''), /Follow-ups section is missing/));
test('Verification missing', () => errorsFor(example.replace(/<details>[\s\S]*<\/details>/, ''), /Verification block is missing/));
test('Verification not in details', () => errorsFor(example.replace(/<details>\n<summary>Verification<\/summary>([\s\S]*)<\/details>/, '## Verification\n$1'), /Verification/));
test('Verification details left open', () => errorsFor(example.replace('<details>', '<details open>'), /must be closed/));
test('Verification not at the bottom', () => errorsFor(`${example}\n\nmore text`, /at the very bottom/));

const capyBadge = '<!-- capy-badge:start -->\n<a href="https://capy.ai/thread/jam_01M98MYEGZSWKFQV31GJQ4ZQQY"><picture><source media="(prefers-color-scheme: dark)" srcset="https://capy.ai/badge/accent-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://capy.ai/badge/accent-light.svg"><img alt="Open in Capy" src="https://capy.ai/badge/accent-light.svg"></picture></a>\n<!-- capy-badge:end -->';

test('Capy badge after Verification passes', () => {
  assert.deepEqual(checkPrBody(`${example}\n\n${capyBadge}\n`), []);
  assert.deepEqual(checkPrBody(`${example}\r\n\r\n${capyBadge.replace(/\n/g, '\r\n')}`), []);
});
test('other content after Verification still fails', () => {
  errorsFor(`${example}\n\n${capyBadge}\n\nmore text`, /at the very bottom/);
  errorsFor(`${example}\n\nmore text\n\n${capyBadge}`, /at the very bottom/);
  errorsFor(`${example}\n\n${capyBadge.replace('Open in Capy', 'Open elsewhere')}`, /at the very bottom/);
  errorsFor(`${example}\n\n${capyBadge.replace('https://capy.ai/thread/', 'https://example.com/thread/')}`, /at the very bottom/);
  errorsFor(`${example}\n\n${capyBadge}\n\n${capyBadge}`, /at the very bottom/);
});
test('SQL code block', () => errorsFor(example.replace('### How it works', '```sql\nselect 1;\n```\n\n### How it works'), /SQL code block/));
test('sections out of order', () => {
  const followUps = example.match(/## Follow-ups\n\n.*\n\n/)[0];
  errorsFor(example.replace(followUps, '').replace('## Evidence', `${followUps}## Evidence`), /out of order/);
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
