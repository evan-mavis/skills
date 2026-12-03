import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, mkdir, readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { validateReview, imageDimensions } from '../estack-capy/skills/ui-review/scripts/validate-review.mjs';
import { diffImages, decodePng, decodeImage, compareCaptures, highlightRegions, highlightReview, DEFAULTS } from '../estack-capy/skills/ui-review/scripts/diff-captures.mjs';
import encodeJpeg from '../estack-capy/skills/ui-review/scripts/vendor/jpeg-js-encoder.mjs';
import { formatDecisions, parseDecisions, toFixList, renderFixList } from '../estack-capy/skills/ui-review/scripts/decisions.mjs';
import { buildRound, ROUND_BUDGET_BYTES, heading, device, highlightCount } from '../estack-capy/skills/ui-review/scripts/build-round.mjs';
import { encodePng, sha256, screen, capture } from '../estack-capy/skills/ui-review/scripts/test/fixtures.mjs';

const WIDTH = 32;
const HEIGHT = 24;
const basePng = encodePng(WIDTH, HEIGHT, screen([])(WIDTH, HEIGHT));
const headPng = encodePng(WIDTH, HEIGHT, screen([{ x: 8, y: 4, width: 8, height: 8, color: [20, 20, 20] }])(WIDTH, HEIGHT));

const image = (bytes, commit) => ({
  src: 'captures/' + (commit === 'a' ? 'before' : 'after') + '.png',
  width: WIDTH,
  height: HEIGHT,
  sha256: sha256(bytes),
  regions: [{ x: 8, y: 4, width: 8, height: 8, label: 'Reminder' }],
  capture: capture(commit),
});

const comparison = (id, overrides = {}) => ({
  id,
  issueId: 'checkout',
  title: 'Request reminder',
  variant: 'desktop',
  tier: 'judgment',
  explanation: 'The reminder moves beside the price.',
  before: image(basePng, 'a'),
  after: image(headPng, 'b'),
  copyDiff: [{ type: 'remove', text: 'Allow up to 5 days' }, { type: 'add', text: 'Allow up to 7 days' }],
  feedback: [],
  ...overrides,
});

const review = () => ({
  title: 'Example review',
  summary: 'A reminder moves beside the price.',
  issues: [{ id: 'checkout', title: 'Checkout', kind: 'feature' }],
  coverage: {
    base: 'a'.repeat(40),
    head: 'b'.repeat(40),
    changedFiles: ['apps/web/checkout.tsx'],
    notUserVisible: [],
    items: [
      surface('checkout-desktop', 'desktop-web', { comparison: 'reminder' }),
      surface('checkout-mobile', 'mobile-web', { uncovered: 'No seeded cart for the phone layout', waiver: { by: 'Evan', at: '2026-11-25T07:10:00Z', quote: 'skip mobile checkout this round' } }),
    ],
  },
  rounds: [{ id: 'round-1', label: 'Round 1', summary: 'Initial', comparisons: [comparison('reminder')] }],
});

function surface(id, platform, overrides) {
  return { id, app: 'web', surface: 'Checkout', kind: 'route', state: 'filled', role: 'buyer', platform, files: ['apps/web/checkout.tsx'], ...overrides };
}

async function withReview(change, check) {
  const directory = await mkdtemp(join(tmpdir(), 'ui-review-test-'));
  try {
    await mkdir(join(directory, 'captures'));
    await writeFile(join(directory, 'captures/before.png'), basePng);
    await writeFile(join(directory, 'captures/after.png'), headPng);
    const data = review();
    change(data.rounds[0].comparisons[0], data);
    await writeFile(join(directory, 'review.json'), JSON.stringify(data));
    await check(() => validateReview(directory), directory, data);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('accepts a review with verified pairs and unchanged assets', () => withReview(() => {}, async run => {
  assert.equal((await run()).comparisons, 1);
}));

for (const [name, change, message] of [
  ['same build labeled Before', c => { c.after.capture.commit = c.before.capture.commit; }, /same build/],
  ['dirty Before', c => { c.before.capture.dirtyPatchSha256 = 'a'.repeat(64); }, /clean baseline/],
  ['mismatched role', c => { c.after.capture.role = 'other'; }, /Pair mismatch/],
  ['altered original bytes', c => { c.after.sha256 = 'a'.repeat(64); }, /hash mismatch/],
  ['wrong capture dimensions', c => { c.after.width = 40; }, /dimensions disagree/],
  ['out of bounds overlay', c => { c.after.regions[0].x = 40; }, /rectangle/],
  ['whole screen highlight', c => { c.after.regions[0] = { x: 0, y: 0, width: WIDTH, height: HEIGHT, label: 'All' }; }, /entire screen/],
  ['missing image without gap', c => { c.before = null; }, /visible gap/],
  ['external asset', c => { c.after.src = 'https://example.com/a.png'; }, /packaged relative/],
  ['invalid copy segment', c => { c.copyDiff[0].type = 'html'; }, /text diff/],
  ['duplicate comparison ID', (c, d) => { d.rounds[0].comparisons.push(c); }, /duplicate ID/],
  ['unknown feedback target', c => { c.feedback.push({ source: 'thread', text: 'Approved', comparisonId: 'unknown', disposition: 'approved' }); }, /Unknown feedback/],
  ['missing tier', c => { c.tier = undefined; }, /Missing tier/],
  ['unknown revision target', c => { c.revises = 'older'; }, /earlier round/],
  ['missing After capture', c => { c.after = null; }, /After screenshot/],
]) test('rejects ' + name, () => withReview(change, run => assert.rejects(run, message)));

test('keeps text-only history only when archived', () => withReview((c, d) => {
  d.coverage.items[0] = surface('checkout-desktop', 'desktop-web', { uncovered: 'Dropped from review' });
  c.before = null;
  c.after = null;
  c.archived = true;
}, async run => assert.equal((await run()).missingCaptures, 0)));

test('reports a gap without failing the review', () => withReview(c => {
  c.before = null;
  c.gap = 'The baseline build cannot start.';
}, async run => {
  const result = await run();
  assert.equal(result.gaps, 1);
  assert.equal(result.missingCaptures, 1);
}));

test('accepts a revision only in a later round', () => withReview((c, d) => {
  c.feedback = [{ source: 'thread', text: 'Move it under the total', comparisonId: 'reminder', disposition: 'fixed' }];
  d.rounds.push({
    id: 'round-2',
    label: 'Round 2',
    summary: 'Fixed reminder',
    comparisons: [comparison('reminder-2', { revises: 'reminder' })],
  });
}, async (run, directory) => {
  assert.equal((await run()).comparisons, 2);
  const html = await buildRound(directory, 'round-2', { inline: true });
  assert.match(html, /Earlier comments/);
  assert.match(html, /Move it under the total/);
  assert.match(html, /data:image\/png;base64,/);
}));

const noRegions = c => { c.before.regions = []; c.after.regions = []; };

for (const [name, change, message] of [
  ['a pair with no highlight regions and no unchanged note', noRegions, /No highlight regions on reminder\. Run diff-captures\.mjs --review/],
  ['an unchanged note beside highlight regions', c => { c.unchanged = 'Nothing moved'; }, /cannot also say nothing changed: reminder/],
  ['an empty unchanged note', c => { noRegions(c); c.unchanged = ' '; }, /Invalid unchanged note: reminder/],
]) test('rejects ' + name, () => withReview(change, run => assert.rejects(run, message)));

test('accepts a pair without regions when its unchanged note says why', () => withReview(c => { noRegions(c); c.unchanged = 'The reminder copy is identical on both sides.'; }, async (run, directory) => {
  assert.equal((await run()).comparisons, 1);
  assert.deepEqual(highlightCount(await buildRound(directory, 'round-1', { inline: true })), { highlighted: 0, total: 1 });
}));

const jpegOf = png => { const { width, height, pixels } = decodePng(png); return Buffer.from(encodeJpeg({ width, height, data: pixels }, 95).data); };

test('decodes JPEG captures and diffs them like PNG', async () => {
  const before = decodeImage(jpegOf(basePng)), after = decodeImage(jpegOf(headPng));
  assert.deepEqual([before.width, before.height, before.pixels.length], [WIDTH, HEIGHT, WIDTH * HEIGHT * 4]);
  const { regions } = diffImages(before, after, { cell: 4, threshold: 24, gap: 1 });
  assert.equal(regions.length, 1);
  assert.ok(regions[0].x <= 8 && regions[0].y <= 4 && regions[0].x + regions[0].width >= 16 && regions[0].y + regions[0].height >= 12);
  assert.throws(() => decodeImage(Buffer.from('GIF89a')), /PNG or JPEG/);
  const directory = await mkdtemp(join(tmpdir(), 'ui-review-jpeg-'));
  try {
    for (const [side, png] of [['base', basePng], ['head', headPng]]) {
      await mkdir(join(directory, side));
      await writeFile(join(directory, side, 'checkout.jpg'), jpegOf(png));
    }
    const result = await compareCaptures(join(directory, 'base'), join(directory, 'head'));
    assert.deepEqual(result.summary, { changed: 1, unchanged: 0, added: 0, removed: 0 });
    assert.equal(result.captures[0].regions[0].id, 'checkout#1');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('highlight regions drop noise, merge to eight boxes, drop full-screen boxes, and number the rest', () => {
  const box = (x, y, changedPixels = 100, size = 10) => ({ x, y, width: size, height: size, changedPixels });
  const many = Array.from({ length: 12 }, (_, index) => box((index % 4) * 200, Math.floor(index / 4) * 200));
  const merged = highlightRegions({ width: 1000, height: 1000, regions: [...many, box(900, 900, 39)] });
  assert.equal(merged.length, 8);
  assert.ok(merged.every(region => region.x < 900), 'a region under 40 changed pixels is dropped');
  assert.equal(merged.reduce((sum, region) => sum + region.changedPixels, 0), 1200);
  assert.deepEqual(merged.map(region => region.label), Array.from({ length: 8 }, (_, index) => 'Changed area ' + (index + 1)));
  assert.deepEqual(highlightRegions({ width: 100, height: 100, regions: [box(0, 0, 5000, 96), box(0, 0, 40)] }).map(region => [region.x, region.width, region.label]), [[0, 10, 'Changed area 1']]);
});

test('diff-captures --review writes regions into every pair without them', () => withReview((c, d) => {
  noRegions(c);
  d.rounds[0].comparisons.push(comparison('same', { after: { ...image(basePng, 'b'), src: 'captures/before.png', regions: [] }, before: { ...image(basePng, 'a'), regions: [] } }));
}, async (run, directory) => {
  await assert.rejects(run, /No highlight regions on reminder/);
  const result = await highlightReview(directory);
  assert.deepEqual(result, { highlighted: ['reminder'], unchanged: ['same'], kept: [] });
  const data = JSON.parse(await readFile(join(directory, 'review.json'), 'utf8'));
  const written = data.rounds[0].comparisons;
  for (const side of ['before', 'after']) {
    const [region] = written[0][side].regions;
    assert.equal(written[0][side].regions.length, 1);
    assert.equal(region.label, 'Changed area 1');
    assert.ok(region.x <= 8 && region.y <= 4 && region.x + region.width >= 16 && region.y + region.height >= 12);
  }
  assert.deepEqual(written[1].after.regions, []);
  await assert.rejects(run, /No highlight regions on same/);
  written[1].unchanged = 'Both sides render the same reminder.';
  await writeFile(join(directory, 'review.json'), JSON.stringify(data));
  assert.equal((await run()).comparisons, 2);
  assert.deepEqual((await highlightReview(directory)).kept, ['reminder']);
}));

test('rejects unrecognized image bytes', () => assert.throws(() => imageDimensions(Buffer.from('not an image')), /PNG or JPEG/));

test('computes changed regions in original pixels', async () => {
  const before = decodePng(basePng);
  const after = decodePng(headPng);
  const result = diffImages(before, after, { cell: 4, threshold: 24, gap: 1 });
  assert.equal(result.regions.length, 1);
  const [region] = result.regions;
  assert.ok(region.x <= 8 && region.y <= 4, 'region starts at or before the change');
  assert.ok(region.x + region.width >= 16 && region.y + region.height >= 12, 'region covers the change');
  assert.equal(diffImages(before, before).regions.length, 0);
});

test('round trips the copied decisions text', () => {
  const text = formatDecisions({
    title: 'Example review',
    round: 'round-1',
    items: [
      { id: 'round-1/reminder', title: 'Request reminder', approved: true, comment: 'Move it under the total' },
      { id: 'round-1/spacing', title: 'Spacing', approved: false, comment: 'Tighten the gap\nShould the label be bold?' },
    ],
    general: 'Keep the sidebar width.',
  });
  const parsed = parseDecisions(text);
  assert.equal(parsed.review, 'Example review');
  assert.equal(parsed.round, 'round-1');
  assert.equal(parsed.items[0].decision, 'approved');
  assert.equal(parsed.items[0].comment, 'Move it under the total');
  assert.equal(parsed.items[1].comment, 'Tighten the gap\nShould the label be bold?');
  assert.equal(parsed.general, 'Keep the sidebar width.');
});

for (const [name, mutate, message] of [
  ['missing header', text => text.replace('ui-review decisions v2', 'notes'), /No ui-review decisions/],
  ['cut off text', text => text.replace(/\nend\n$/, '\n'), /cut off/],
  ['unknown decision', text => text.replace('decision: approved', 'decision: maybe'), /Unknown decision/],
]) test('rejects decisions with ' + name, () => {
  const text = formatDecisions({ title: 'Example review', round: 'round-1', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: true }] });
  assert.throws(() => parseDecisions(mutate(text)), message);
});

test('rejects a paste for another round or an unknown comparison', () => {
  const data = review();
  const other = formatDecisions({ title: 'Another review', round: 'round-1', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: true }] });
  assert.throws(() => toFixList(parseDecisions(other), data), /another review/);
  const ghost = formatDecisions({ title: data.title, round: 'round-1', items: [{ id: 'round-9/ghost', title: 'Ghost', approved: true }] });
  assert.throws(() => toFixList(parseDecisions(ghost), data), /Unknown item/);
  const late = formatDecisions({ title: data.title, round: 'round-4', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: true }] });
  assert.throws(() => toFixList(parseDecisions(late), data), /Unknown round/);
});

test('turns a pasted round into a fix list', () => {
  const data = review();
  data.rounds[0].comparisons.push(comparison('spacing', { title: 'Card spacing' }));
  const text = formatDecisions({
    title: data.title,
    round: 'round-1',
    items: [
      { id: 'round-1/reminder', title: 'Request reminder', approved: true },
      { id: 'round-1/spacing', title: 'Card spacing', approved: false, comment: 'Tighten the gap\nShould the label be bold?' },
    ],
  });
  const list = toFixList(parseDecisions(text), data);
  assert.deepEqual(list.approved.map(item => item.id), ['round-1/reminder']);
  assert.deepEqual(list.fixes.map(item => item.requests), [['Tighten the gap']]);
  assert.deepEqual(list.questions.map(item => item.text), ['Should the label be bold?']);
  assert.deepEqual(list.missing, []);
  const markdown = renderFixList(list);
  assert.match(markdown, /Tighten the gap/);
  assert.match(markdown, /Questions to answer/);
});

test('treats silence after a review as approval and a missing item as unapproved', () => {
  const data = review();
  data.rounds[0].comparisons.push(comparison('spacing', { title: 'Card spacing' }));
  const text = formatDecisions({ title: data.title, round: 'round-1', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: false }] });
  const list = toFixList(parseDecisions(text), data);
  assert.deepEqual(list.implicitlyApproved.map(item => item.id), ['round-1/reminder']);
  assert.deepEqual(list.missing.map(item => item.id), ['round-1/spacing']);
});

test('builds one self-contained html round with a clipboard fallback', () => withReview(() => {}, async (run, directory) => {
  await run();
  const html = await buildRound(directory, 'round-1', { inline: true });
  assert.match(html, /data:image\/png;base64,/);
  assert.match(html, /Copy all decisions/);
  assert.doesNotMatch(html, /id="export-(?:panel|text|status)"/);
  assert.match(html, /navigator\.clipboard/);
  assert.match(html, /execCommand/);
  assert.match(html, /ui-review decisions v2/);
  assert.doesNotMatch(html, /captures\/before\.png/);
  await assert.rejects(buildRound(directory, 'round-9', { inline: true }), /Unknown round/);
}));

test('the final doc shows the latest revision only', () => withReview((c, d) => {
  d.rounds.push({ id: 'round-2', label: 'Round 2', summary: 'Revised', comparisons: [comparison('reminder-2', { revises: 'reminder', title: 'Request reminder, revised' })] });
}, async (run, directory) => {
  await run();
  const html = await buildRound(directory, undefined, { final: true, inline: true });
  assert.match(html, /Request reminder, revised/);
  assert.doesNotMatch(html, /"title":"Request reminder"/);
  assert.match(html, /Final design/);
}));

test('an end-to-end round parses back into the next fix list', () => withReview((c, d) => {
  c.feedback = [{ source: 'thread', text: 'Move it under the total', comparisonId: 'reminder', disposition: 'fixed' }];
  d.rounds[0].comparisons.push(comparison('spacing', {
    title: 'Card spacing',
    feedback: [{ source: 'thread', text: 'Tighten the gap', comparisonId: 'spacing', disposition: 'unresolved' }],
  }));
  d.rounds.push({
    id: 'round-2',
    label: 'Round 2',
    summary: 'After the first pass',
    comparisons: [
      comparison('reminder-2', { revises: 'reminder' }),
      comparison('spacing-2', { revises: 'spacing', title: 'Card spacing, tightened' }),
    ],
  });
}, async (run, directory) => {
  await run();
  const first = formatDecisions({
    title: 'Example review',
    round: 'round-1',
    items: [
      { id: 'round-1/reminder', title: 'Request reminder', approved: false, comment: 'Move it under the total' },
      { id: 'round-1/spacing', title: 'Card spacing', approved: false, comment: 'Tighten the gap' },
    ],
  });
  await writeFile(join(directory, 'decisions.txt'), first);
  const reviewData = JSON.parse(await readFile(join(directory, 'review.json'), 'utf8'));
  const firstList = toFixList(parseDecisions(first), reviewData);
  assert.equal(firstList.fixes.length, 2);

  const html = await buildRound(directory, 'round-2', { inline: true });
  assert.match(html, /fixed/);
  assert.match(html, /open/);
  assert.match(html, /Move it under the total/);
}));

const buildCli = join(import.meta.dirname, '../estack-capy/skills/ui-review/scripts/build-round.mjs');

async function withCaptures(width, height, pixel, capture, check) {
  await withReview(() => {}, async (run, directory, data) => {
    const before = encodePng(width, height, pixel(1));
    const after = encodePng(width, height, pixel(2));
    await writeFile(join(directory, 'captures/before.png'), before);
    await writeFile(join(directory, 'captures/after.png'), after);
    const c = data.rounds[0].comparisons[0];
    for (const [side, bytes] of [[c.before, before], [c.after, after]]) Object.assign(side, { width, height, sha256: sha256(bytes), capture: { ...side.capture, ...capture } });
    await writeFile(join(directory, 'review.json'), JSON.stringify(data));
    await run();
    await check(directory);
  });
}

const embedded = html => [...html.matchAll(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/g)].map(match => imageDimensions(Buffer.from(match[1], 'base64')));

test('embeds 2x captures as JPEG at 75% and leaves the original PNGs alone', () => withCaptures(390, 844, seed => (x, y) => [(x * seed) & 255, (y * seed) & 255, 128],
  { viewport: { width: 195, height: 422, deviceScaleFactor: 2 } }, async directory => {
    const original = await readFile(join(directory, 'captures/after.png'));
    const html = await buildRound(directory, 'round-1', { inline: true });
    assert.deepEqual(embedded(html), [{ width: 293, height: 633 }, { width: 293, height: 633 }]);
    assert.match(html, /"width":390,"height":844/);
    assert.deepEqual(await readFile(join(directory, 'captures/after.png')), original);
  }));

test('reports the round size and fails above the budget', async () => {
  const run = directory => promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', join(directory, 'round.html'), '--inline']);
  await withReview(() => {}, async (validate, directory) => {
    const { stdout } = await run(directory);
    assert.match(stdout, /MB of the 3\.5 MB budget/);
  });
  const noise = () => { const bytes = randomBytes(1400 * 1100 * 3); return (x, y) => bytes.subarray((y * 1400 + x) * 3, (y * 1400 + x) * 3 + 3); };
  await withCaptures(1400, 1100, noise, {}, async directory => {
    const failure = await run(directory).then(() => null, error => error);
    assert.ok(failure, 'build should exit non-zero over budget');
    assert.match(failure.stderr, /Over budget: .* is \d+\.\d MB, above the 3\.5 MB budget/);
    assert.ok((await readFile(join(directory, 'round.html'))).length > ROUND_BUDGET_BYTES);
  });
});

const linkedSources = html => [...html.matchAll(/"src":"([^"]+)"/g)].map(match => match[1]);

test('a linked round writes relative image paths that resolve beside the html', () => withReview((c, d) => {
  d.rounds.push({ id: 'round-2', label: 'Round 2', summary: 'Revised', comparisons: [comparison('reminder-2', { revises: 'reminder' })] });
}, async (run, directory) => {
  await run();
  const output = join(directory, 'rounds/round-2/round-2.html');
  await mkdir(join(directory, 'rounds/round-2'), { recursive: true });
  const html = await buildRound(directory, 'round-2', { output });
  assert.doesNotMatch(html, /data:/);
  const sources = linkedSources(html);
  assert.deepEqual(sources, ['images/round-2/reminder-2-before.png', 'images/round-2/reminder-2-after.png']);
  for (const src of sources) {
    const bytes = await readFile(join(directory, 'rounds/round-2', src));
    assert.deepEqual(imageDimensions(bytes), { width: WIDTH, height: HEIGHT });
  }
  await assert.rejects(buildRound(directory, 'round-2'), /needs the output path/);
}));

test('a linked round keeps the compression and writes 2x captures as 75% JPEG files', () => withCaptures(390, 844, seed => (x, y) => [(x * seed) & 255, (y * seed) & 255, 128],
  { viewport: { width: 195, height: 422, deviceScaleFactor: 2 } }, async directory => {
    const output = join(directory, 'out/round-1.html');
    await mkdir(join(directory, 'out'));
    const html = await buildRound(directory, 'round-1', { output });
    assert.doesNotMatch(html, /data:/);
    const sources = linkedSources(html);
    assert.deepEqual(sources, ['images/round-1/reminder-before.jpg', 'images/round-1/reminder-after.jpg']);
    for (const src of sources) assert.deepEqual(imageDimensions(await readFile(join(directory, 'out', src))), { width: 293, height: 633 });
  }));

test('the CLI builds linked by default without the inline budget', async () => {
  const noise = () => { const bytes = randomBytes(1400 * 1100 * 3); return (x, y) => bytes.subarray((y * 1400 + x) * 3, (y * 1400 + x) * 3 + 3); };
  await withCaptures(1400, 1100, noise, {}, async directory => {
    const output = join(directory, 'rounds/round-1/round-1.html');
    const { stdout } = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', output]);
    assert.match(stdout, /Deliver the whole folder/);
    const html = await readFile(output, 'utf8');
    assert.doesNotMatch(html, /data:/);
    for (const src of linkedSources(html)) assert.ok((await readFile(join(directory, 'rounds/round-1', src))).length > 0);
  });
});

test('the build CLI prints how many comparisons carry highlights', () => withReview(() => {}, async (run, directory) => {
  const output = join(directory, 'rounds/round-1/round-1.html');
  const { stdout } = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', output]);
  assert.match(stdout, /Highlights: 1 of 1 comparisons\./);
}));

test('the build CLI ends with the file link to the html it wrote', () => withReview(() => {}, async (run, directory) => {
  const lastLine = stdout => stdout.trimEnd().split('\n').at(-1);
  const output = join(directory, 'rounds/round-1/round-1.html');
  const linked = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', output]);
  assert.equal(lastLine(linked.stdout), pathToFileURL(output).href);
  assert.match(lastLine(linked.stdout), /^file:\/\/\/.*\/rounds\/round-1\/round-1\.html$/);
  const inline = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', 'round.html', '--inline'], { cwd: directory });
  assert.equal(lastLine(inline.stdout), pathToFileURL(join(await realpath(directory), 'round.html')).href);
}));

test('the build CLI flags a round where no comparison carries a highlight', () => withReview(c => { noRegions(c); c.unchanged = 'Nothing visible changed.'; }, async (run, directory) => {
  const output = join(directory, 'rounds/round-1/round-1.html');
  const { stderr } = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', output]);
  assert.match(stderr, /Highlights: 0 of 1 comparisons\. None of them marks a change\. Run diff-captures\.mjs --review/);
}));

test('keeps the sidebar beside the comparisons down to 600px', () => withReview(() => {}, async (run, directory) => {
  const html = await buildRound(directory, 'round-1', { inline: true });
  assert.match(html, /@media \(max-width: 600px\) \{ body \{ grid-template-columns: 1fr; \}/);
  assert.doesNotMatch(html, /max-width: 880px/);
}));

const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .find(candidate => candidate && spawnSync(candidate, ['--version']).status === 0);

const designReview = (c, d) => {
  d.pr = 12;
  d.feature = 'Reminders';
  d.rounds[0].comparisons.push(
    comparison('spacing', { title: 'Card spacing on a phone', variant: 'mobile 390' }),
    comparison('tablet', { title: 'Tablet layout', variant: 'tablet' }),
  );
  d.coverage.items[1] = surface('checkout-mobile', 'mobile-web', { comparison: 'spacing' });
};

test('validates the optional PR number and feature name', async () => {
  await withReview(designReview, async run => assert.equal((await run()).comparisons, 3));
  for (const [, change, message] of [
    ['a PR number that is not a positive integer', d => { d.pr = '12'; }, /Invalid PR number/],
    ['an empty feature name', d => { d.feature = ' '; }, /Invalid feature name/],
  ]) await withReview((c, d) => change(d), run => assert.rejects(run, message));
});

test('the sidebar title is display text and the export keeps the review title', () => withReview(designReview, async (run, directory) => {
  const html = await buildRound(directory, 'round-1', { inline: true });
  const data = JSON.parse(/<script id="review-data" type="application\/json">(.*?)<\/script>/s.exec(html)[1]);
  assert.equal(data.heading, 'PR #12: Reminders');
  assert.equal(data.title, 'Example review');
  assert.deepEqual(data.items.map(item => item.device), ['desktop', 'mobile', 'tablet']);
  assert.equal(heading({ title: 'Example review', pr: 7 }), 'PR #7: Example review');
  assert.equal(heading({ title: 'Example review' }), 'Example review');
  assert.equal(device('Phone 390'), 'mobile');
}));

test('the round drops the counter, general notes, closing note, tier badge, and row status', () => withReview(() => {}, async (run, directory) => {
  const html = await buildRound(directory, 'round-1', { inline: true });
  for (const removed of [/id="progress"/, /id="general"/, /Notes on the whole review/, /Copy your decisions before closing/, /class="tier"/, /class="dot/, /Looks good to me/, /prefers-color-scheme: dark/]) assert.doesNotMatch(html, removed);
  assert.match(html, /<label class="looks-good"><span>Looks good<\/span><input type="checkbox" id="approve"><\/label>/);
  assert.match(html, /--accent: #6248FF;/);
}));

test('decisions without a general line still parse into a fix list', () => {
  const text = formatDecisions({ title: 'Example review', round: 'round-1', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: true }] });
  assert.doesNotMatch(text, /general:/);
  const parsed = parseDecisions(text);
  assert.equal(parsed.general, '');
  assert.deepEqual(toFixList(parsed, review()).approved.map(item => item.id), ['round-1/reminder']);
});

const harness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const key = (name, options = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }));
  const state = () => ({ current, approved: [...approved] });
  const result = { heading: el('title').textContent, rows: [...document.querySelectorAll('#nav .row')].map(row => ({ icon: !!row.querySelector('svg'), title: row.textContent, native: row.hasAttribute('title') || !!row.querySelector('[title], input') })) };
  await wait(500); result.images = [...el('pair').querySelectorAll('img')].map(img => [img.getAttribute('src').startsWith('images/'), img.loading, img.complete && img.naturalWidth > 0]);
  key('a'); result.aKey = state(); await wait(200); result.aKeyLater = state();
  go(0); key('a'); await wait(200); result.uncheck = state();
  key('a'); key('a'); await wait(200); result.quickUncheck = state();
  key('a', { metaKey: true }); key('a', { ctrlKey: true }); key('a', { altKey: true }); result.modifiers = state();
  el('comment').focus(); key('a'); result.inComment = state(); el('comment').blur();
  el('approve').click(); result.click = { ...state(), focused: document.activeElement === el('approve') }; await wait(200); result.clickLater = state();
  key('ArrowRight'); result.arrow = state();
  el('approve').click(); await wait(200); result.last = state();
  go(0);
  document.querySelector('#pair [data-enlarge="1"]').click();
  result.lightbox = { open: !el('lightbox').hidden, side: el('lightbox').querySelector('.shot').dataset.side, buttons: el('lightbox').querySelectorAll('button').length };
  key('ArrowLeft'); result.lightboxLeft = { side: el('lightbox').querySelector('.shot').dataset.side, current };
  key('ArrowRight'); result.lightboxRight = el('lightbox').querySelector('.shot').dataset.side;
  key('Escape'); result.escape = el('lightbox').hidden;
  document.querySelector('#pair [data-enlarge="0"]').click(); el('lightbox').click(); result.clickClose = el('lightbox').hidden;
  const handle = el('resize'), width = () => getComputedStyle(document.querySelector('aside')).width;
  result.sidebar = [width()];
  handle.dispatchEvent(new PointerEvent('pointerdown', { clientX: 20, pointerId: 1, bubbles: true })); result.sidebar.push(width());
  handle.dispatchEvent(new PointerEvent('pointermove', { clientX: 2000, pointerId: 1, bubbles: true })); result.sidebar.push(width());
  handle.dispatchEvent(new PointerEvent('pointermove', { clientX: 320, pointerId: 1, bubbles: true })); result.sidebar.push(width());
  handle.dispatchEvent(new PointerEvent('pointerup', { clientX: 320, pointerId: 1, bubbles: true }));
  handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); result.sidebar.push(width());
  document.querySelectorAll('#nav .row')[1].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  result.tip = { shown: !el('tip').hidden, text: el('tip').textContent };
  const visible = () => [...document.body.querySelectorAll('*')].filter(node => node.getClientRects().length && node.getBoundingClientRect().right > 0 && getComputedStyle(node).opacity !== '0').length;
  const shown = visible();
  let clipboard = null;
  navigator.clipboard.writeText = async text => { clipboard = text; };
  el('export').click(); await wait(50);
  result.copy = { label: el('export').textContent, added: visible() - shown, panel: !!document.querySelector('#export-panel, #export-text, #export-status') };
  await wait(1700); result.copy.labelLater = el('export').textContent;
  result.exported = clipboard;
  navigator.clipboard.writeText = async () => { throw new Error('blocked'); };
  let fallback = null;
  document.execCommand = command => { const box = document.activeElement; fallback = { command, text: box.value, offscreen: box.getBoundingClientRect().right <= 0 }; return true; };
  el('export').click(); await wait(50);
  result.fallback = { ...fallback, label: el('export').textContent, added: visible() - shown, textareas: document.querySelectorAll('textarea').length };
  document.execCommand = () => false;
  el('export').click(); await wait(50);
  result.failed = { label: el('export').textContent, added: visible() - shown, textareas: document.querySelectorAll('textarea').length };
  await wait(1700); result.failed.labelLater = el('export').textContent;
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
})();
</script>`;

test('drives the round in a browser: Looks good, the A key, the lightbox, resizing, the tooltip, and copy', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => {
  const page = join(directory, 'round.html');
  await writeFile(page, (await buildRound(directory, 'round-1', { output: page })).replace('</body>', harness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const { stdout } = await promisify(execFile)(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--user-data-dir=' + profile, '--window-size=1200,900', '--virtual-time-budget=10000', '--dump-dom', pathToFileURL(page).href], { maxBuffer: 64 * 1024 * 1024 });
    const match = /<output id="results">(.*?)<\/output>/s.exec(stdout);
    assert.ok(match, 'the harness did not finish');
    const result = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
    const [first, second, third] = ['round-1/reminder', 'round-1/spacing', 'round-1/tablet'];
    assert.equal(result.heading, 'PR #12: Reminders');
    assert.deepEqual(result.images, [[true, 'lazy', true], [true, 'lazy', true]]);
    assert.deepEqual(result.rows.map(row => [row.icon, row.title, row.native]), [[true, 'Request reminder', false], [true, 'Card spacing on a phone', false], [true, 'Tablet layout', false]]);
    assert.deepEqual(result.aKey, { current: 0, approved: [first] });
    assert.deepEqual(result.aKeyLater, { current: 1, approved: [first] });
    assert.deepEqual(result.uncheck, { current: 0, approved: [] });
    assert.deepEqual(result.quickUncheck, { current: 0, approved: [] });
    assert.deepEqual(result.modifiers, { current: 0, approved: [] });
    assert.deepEqual(result.inComment, { current: 0, approved: [] });
    assert.deepEqual(result.click, { current: 0, approved: [first], focused: false });
    assert.deepEqual(result.clickLater, { current: 1, approved: [first] });
    assert.deepEqual(result.arrow, { current: 2, approved: [first] });
    assert.deepEqual(result.last, { current: 2, approved: [first, third] });
    assert.deepEqual(result.lightbox, { open: true, side: '1', buttons: 0 });
    assert.deepEqual(result.lightboxLeft, { side: '0', current: 0 });
    assert.equal(result.lightboxRight, '1');
    assert.equal(result.escape, true);
    assert.equal(result.clickClose, true);
    assert.deepEqual(result.sidebar, ['268px', '180px', '560px', '320px', '268px']);
    assert.deepEqual(result.tip, { shown: true, text: 'Card spacing on a phonemobile' });
    assert.deepEqual(result.copy, { label: 'Copied', added: 0, panel: false, labelLater: 'Copy all decisions' });
    assert.deepEqual(result.fallback, { command: 'copy', text: result.exported, offscreen: true, label: 'Copied', added: 0, textareas: 1 });
    assert.deepEqual(result.failed, { label: 'Copy failed', added: 0, textareas: 1, labelLater: 'Copy all decisions' });
    assert.ok(result.exported.startsWith('ui-review decisions v2\nreview: Example review\nround: round-1\ndirectory: ' + directory + '\nhead: ' + 'b'.repeat(40) + '\n'), result.exported);
    const list = toFixList(parseDecisions(result.exported), JSON.parse(await readFile(join(directory, 'review.json'), 'utf8')));
    assert.deepEqual(list.approved.map(item => item.id), [first, third]);
    assert.deepEqual(list.implicitlyApproved.map(item => item.id), [second]);
    assert.equal(list.general.length, 0);
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));

for (const [name, change, message] of [
  ['a review without an inventory', d => { delete d.coverage; }, /Missing coverage inventory/],
  ['an empty inventory', d => { d.coverage.items = []; }, /Empty coverage inventory/],
  ['a changed UI file in no item', d => { d.coverage.changedFiles.push('apps/mobile/Cart.tsx'); }, /Changed UI files in no inventory item.*apps\/mobile\/Cart\.tsx/],
  ['an item file outside the diff', d => { d.coverage.items[0].files = ['apps/web/other.tsx']; }, /must come from coverage\.changedFiles/],
  ['an item with a comparison and an uncovered reason', d => { d.coverage.items[0].uncovered = 'Also missing'; }, /not both/],
  ['an item with neither', d => { delete d.coverage.items[1].uncovered; delete d.coverage.items[1].waiver; }, /not both/],
  ['an unknown comparison', d => { d.coverage.items[0].comparison = 'ghost'; }, /missing, archived, or uncaptured/],
  ['an archived comparison', (d, c) => { c.archived = true; }, /missing, archived, or uncaptured/],
  ['a platform that disagrees with the variant', d => { d.coverage.items[1] = surface('checkout-mobile', 'mobile-web', { comparison: 'reminder' }); }, /disagrees with the comparison variant/],
  ['a desktop item without a mobile twin', d => { d.coverage.items.pop(); }, /needs a mobile-web item/],
  ['a mobile item without a desktop twin', d => { d.coverage.items[0] = surface('checkout-native', 'native', { comparison: 'reminder' }); }, /needs a desktop-web item/],
  ['an unknown platform', d => { d.coverage.items[0].platform = 'watch'; }, /Incomplete inventory item/],
  ['an item without a role', d => { d.coverage.items[0].role = ''; }, /Incomplete inventory item/],
  ['a waiver without the reviewer\'s words', d => { delete d.coverage.items[1].waiver.quote; }, /A waiver needs/],
  ['a waiver on a captured item', d => { d.coverage.items[0].waiver = { by: 'Evan', at: '2026-11-25T07:10:00Z', quote: 'fine' }; }, /A waiver needs an uncovered item/],
  ['a not-user-visible file without a reason', d => { d.coverage.changedFiles.push('apps/web/types.tsx'); d.coverage.notUserVisible.push({ file: 'apps/web/types.tsx', reason: ' ' }); }, /Not user-visible needs/],
  ['a duplicate inventory id', d => { d.coverage.items[1].id = 'checkout-desktop'; }, /duplicate inventory ID/],
]) test('coverage rejects ' + name, () => withReview((c, d) => change(d, c), run => assert.rejects(run, message)));

test('reports inventory against captured', () => withReview((c, d) => {
  d.coverage.changedFiles.push('apps/web/types.tsx');
  d.coverage.notUserVisible.push({ file: 'apps/web/types.tsx', reason: 'Type-only module' });
  d.coverage.items.push(surface('receipt-native', 'native', { surface: 'Receipt', uncovered: 'No Mac with the iOS Simulator was online' }));
}, async run => {
  const { coverage } = await run();
  assert.deepEqual([coverage.inventory, coverage.captured, coverage.waived, coverage.uncovered], [3, 1, 1, 1]);
  assert.deepEqual(coverage.open.map(entry => entry.id), ['receipt-native']);
}));

test('the final doc is gated on every inventory item being captured or waived', () => withReview((c, d) => {
  delete d.coverage.items[1].waiver;
}, async (run, directory, data) => {
  await run();
  const html = await buildRound(directory, 'round-1', { inline: true });
  const round = JSON.parse(/<script id="review-data" type="application\/json">(.*?)<\/script>/s.exec(html)[1]);
  assert.deepEqual(round.coverage.gaps.map(gap => [gap.id, gap.status, gap.reason]), [['checkout-mobile', 'uncovered', 'No seeded cart for the phone layout']]);
  assert.match(html, /Not captured · /);
  await assert.rejects(buildRound(directory, undefined, { final: true, inline: true }), /Coverage gate: 1 of 2 inventory items are uncaptured without a recorded waiver: checkout-mobile/);
  data.coverage.items[1].waiver = { by: 'Evan', at: '2026-11-25T07:10:00Z', quote: 'skip it' };
  await writeFile(join(directory, 'review.json'), JSON.stringify(data));
  assert.match(await buildRound(directory, undefined, { final: true, inline: true }), /Final design/);
}));

test('the sidebar lists comparisons first and collapses the uncaptured items last', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview((c, d) => {
  delete d.coverage.items[1].waiver;
}, async (run, directory) => {
  const page = join(directory, 'round.html');
  await writeFile(page, await buildRound(directory, 'round-1', { output: page }));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const { stdout } = await promisify(execFile)(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--user-data-dir=' + profile, '--window-size=1200,900', '--virtual-time-budget=10000', '--dump-dom', pathToFileURL(page).href], { maxBuffer: 64 * 1024 * 1024 });
    const nav = /<nav id="nav"[^>]*>(.*?)<\/nav>/s.exec(stdout)[1];
    const comparison = nav.indexOf('<a class="row"'), gap = nav.indexOf('data-gap=');
    assert.ok(comparison >= 0 && gap > comparison, 'the first comparison comes before any uncaptured row');
    const gaps = /<details([^>]*)><summary>([^<]*)<\/summary>(?:(?!<\/details>).)*data-gap=/s.exec(nav.slice(nav.lastIndexOf('<details')));
    assert.doesNotMatch(gaps[1], /\bopen\b/);
    assert.equal(gaps[2], 'Not captured · 1');
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));

test('the fix list ends with the coverage count and each gap', () => {
  const data = review();
  const text = formatDecisions({ title: data.title, round: 'round-1', items: [{ id: 'round-1/reminder', title: 'Reminder', approved: true }] });
  const markdown = renderFixList(toFixList(parseDecisions(text), data));
  assert.match(markdown, /## Coverage\n\n1 of 2 inventory items captured, 1 waived, 0 uncovered\./);
  assert.match(markdown, /- waived: web Checkout, filled, buyer \(checkout-mobile, mobile-web\): No seeded cart for the phone layout Waived by Evan: "skip mobile checkout this round"/);
});

const coverageCli = join(import.meta.dirname, '../estack-capy/skills/ui-review/scripts/coverage.mjs');

test('coverage.mjs records the changed UI files and fails on unmapped ones', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'ui-review-repo-'));
  const git = (...args) => spawnSync('git', ['-C', repo, '-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], { encoding: 'utf8' }).stdout.trim();
  const put = async (file, text) => { await mkdir(join(repo, file, '..'), { recursive: true }); await writeFile(join(repo, file), text); };
  try {
    git('init', '-q');
    await put('apps/web/Page.tsx', 'a');
    git('add', '.'); git('commit', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    for (const file of ['apps/web/Page.tsx', 'apps/web/Page.test.tsx', 'apps/mobile/Cart.tsx', 'apps/api/route.ts']) await put(file, 'b');
    git('add', '.'); git('commit', '-qm', 'head');
    const head = git('rev-parse', 'HEAD');
    await withReview((c, d) => {
      Object.assign(d.coverage, { base, head, changedFiles: [] });
      d.coverage.items.forEach(entry => { entry.files = ['apps/web/Page.tsx']; });
    }, async (run, directory) => {
      const cli = (...args) => spawnSync(process.execPath, [coverageCli, directory, repo, ...args], { encoding: 'utf8' });
      const stale = cli();
      assert.equal(stale.status, 1);
      assert.match(stale.stderr, /stale or missing/);
      const first = cli('--write');
      assert.equal(first.status, 1);
      assert.match(first.stdout, /Changed UI files: 2 \(apps\/mobile 1, apps\/web 1\)/);
      assert.match(first.stderr, /1 changed UI files are in no inventory item[\s\S]*apps\/mobile\/Cart\.tsx/);
      const data = JSON.parse(await readFile(join(directory, 'review.json'), 'utf8'));
      assert.deepEqual(data.coverage.changedFiles, ['apps/mobile/Cart.tsx', 'apps/web/Page.tsx']);
      data.coverage.items.push(surface('cart-native', 'native', { app: 'mobile', surface: 'Cart', files: ['apps/mobile/Cart.tsx'], uncovered: 'No Mac with the iOS Simulator was online' }));
      await writeFile(join(directory, 'review.json'), JSON.stringify(data));
      const second = cli();
      assert.equal(second.status, 0, second.stderr);
      assert.match(second.stdout, /Inventory 3: captured 1, waived 1, uncovered 1/);
      assert.match(second.stdout, /uncovered: cart-native \(native\) No Mac/);
      assert.equal((await run()).coverage.uncovered, 1);
    });
  } finally {
    await rm(repo, { recursive: true, force: true });
  }
});

const STATE_KEY = 'ui-review-state:Example review:round-1';
const stateHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const phase = new URLSearchParams(location.search).get('phase');
  const rows = () => [...document.querySelectorAll('#nav a.row')];
  const firstRows = rows();
  const initial = firstRows.map(row => row.dataset.mark || '');
  if (phase === 'both') {
    el('comment').value = 'Move it under the total';
    el('comment').dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (phase === 'mark') {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true }));
    await wait(200);
    go(2);
    el('comment').value = 'Tighten the gap\nMatch the card radius';
    el('comment').dispatchEvent(new Event('input', { bubbles: true }));
  }
  await wait(100);
  go(0);
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify({ title: el('item-title').textContent, approved: [...approved], comments: Object.fromEntries([...comments].filter(([, text]) => text)), checked: el('approve').checked, stored: localStorage.getItem('${STATE_KEY}'), initial, marks: rows().map(row => row.dataset.mark || ''), symbols: rows().map(row => getComputedStyle(row.querySelector('.mark'), '::after').content), fills: rows().map(row => getComputedStyle(row.querySelector('.mark')).backgroundColor), opacity: rows().map(row => getComputedStyle(row.querySelector('span')).opacity), sameRows: rows().every((row, index) => row === firstRows[index]) });
  document.body.append(output);
})();
</script>`;

async function openRound(page, profile, query = '') {
  const { stdout } = await promisify(execFile)(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--user-data-dir=' + profile, '--window-size=1200,900', '--virtual-time-budget=10000', '--dump-dom', pathToFileURL(page).href + query], { maxBuffer: 64 * 1024 * 1024 });
  const match = /<output id="results">(.*?)<\/output>/s.exec(stdout);
  assert.ok(match, 'the harness did not finish');
  return JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}

async function withRoundPage(directory, { before = '', seed } = {}, check) {
  const page = join(directory, 'round.html');
  const html = await buildRound(directory, 'round-1', { output: page, seed });
  await writeFile(page, html.replace('<script id="review-data"', before + '<script id="review-data"').replace('</body>', stateHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try { await check(query => openRound(page, profile, query)); } finally { await rm(profile, { recursive: true, force: true }); }
}

test('marks and comments autosave and survive a reload', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => withRoundPage(directory, {}, async open => {
  const marked = await open('?phase=mark');
  const expected = { approved: ['round-1/reminder'], comments: { 'round-1/tablet': 'Tighten the gap\nMatch the card radius' } };
  assert.deepEqual(JSON.parse(marked.stored), { ...expected, pins: {}, applies: {} });
  const reloaded = await open();
  assert.deepEqual({ approved: reloaded.approved, comments: reloaded.comments }, expected);
  assert.equal(reloaded.checked, true);
})));

test('sidebar rows mark reviewed comparisons in place and keep the marks after a reload', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => withRoundPage(directory, {}, async open => {
  const marked = await open('?phase=mark');
  assert.deepEqual(marked.initial, ['', '', '']);
  assert.deepEqual(marked.marks, ['approved', '', 'comment']);
  assert.deepEqual(marked.symbols, ['"✓"', 'none', '"!"']);
  assert.deepEqual(marked.fills, ['rgb(98, 72, 255)', 'rgba(0, 0, 0, 0)', 'rgb(0, 0, 0)']);
  assert.deepEqual(marked.opacity, ['1', '1', '0.5']);
  assert.equal(marked.sameRows, true);
  const both = await open('?phase=both');
  assert.deepEqual(both.initial, ['approved', '', 'comment']);
  assert.deepEqual(both.marks, ['comment', '', 'comment']);
  assert.equal(both.sameRows, true);
  const reloaded = await open();
  assert.deepEqual(reloaded.initial, ['comment', '', 'comment']);
  assert.deepEqual(reloaded.symbols, ['"!"', 'none', '"!"']);
})));

test('sidebar marks start from the --seed decisions and dim reviewed rows except the current one', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => {
  const seed = formatDecisions({ title: 'Example review', round: 'round-1', items: [
    { id: 'round-1/reminder', title: 'Request reminder', approved: true },
    { id: 'round-1/spacing', title: 'Card spacing on a phone', approved: true, comment: 'Tighten the gap' },
    { id: 'round-1/tablet', title: 'Tablet layout', approved: false },
  ] });
  await withRoundPage(directory, { seed }, async open => {
    const result = await open();
    assert.deepEqual(result.initial, ['approved', 'comment', '']);
    assert.deepEqual(result.opacity, ['1', '0.5', '1']);
  });
}));

test('ignores stored state that does not parse or names missing comparisons', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, async () => {
  for (const value of ['{not json', '"text"', 'null', '[]', JSON.stringify({ approved: 'round-1/reminder', comments: {} }), JSON.stringify({ approved: [], comments: [] }), JSON.stringify({ approved: ['round-1/ghost'], comments: {} }), JSON.stringify({ approved: ['round-1/reminder'], comments: { 'round-0/gone': 'Old note' } }), JSON.stringify({ approved: [], comments: { 'round-1/reminder': 7 } })]) {
    await withReview(designReview, async (run, directory) => withRoundPage(directory, { before: '<script>localStorage.setItem(' + JSON.stringify(STATE_KEY) + ', ' + JSON.stringify(value) + ')</script>' }, async open => {
      const result = await open();
      assert.equal(result.title, 'Request reminder', value);
      assert.deepEqual({ approved: result.approved, comments: result.comments }, { approved: [], comments: {} }, value);
    }));
  }
});

test('--seed preloads copied decisions, and saved state wins over the seed', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => {
  const seed = formatDecisions({ title: 'Example review', round: 'round-1', items: [
    { id: 'round-1/reminder', title: 'Request reminder', approved: true },
    { id: 'round-1/spacing', title: 'Card spacing on a phone', approved: false, comment: 'Tighten the gap\nMatch the radius' },
    { id: 'round-1/tablet', title: 'Tablet layout', approved: false },
  ] });
  await withRoundPage(directory, { seed }, async open => {
    const result = await open();
    assert.deepEqual({ approved: result.approved, comments: result.comments }, { approved: ['round-1/reminder'], comments: { 'round-1/spacing': 'Tighten the gap\nMatch the radius' } });
  });
  const saved = JSON.stringify({ approved: ['round-1/tablet'], comments: {} });
  await withRoundPage(directory, { seed, before: '<script>localStorage.setItem(' + JSON.stringify(STATE_KEY) + ', ' + JSON.stringify(saved) + ')</script>' }, async open => {
    const result = await open();
    assert.deepEqual({ approved: result.approved, comments: result.comments }, { approved: ['round-1/tablet'], comments: {} });
  });
}));

test('--seed rejects decisions from another round or for comparisons the round does not show', () => withReview(designReview, async (run, directory) => {
  const output = join(directory, 'round.html');
  const decisions = (round, id) => formatDecisions({ title: 'Example review', round, items: [{ id, title: 'x', approved: true }] });
  await assert.rejects(buildRound(directory, 'round-1', { output, seed: decisions('round-2', 'round-2/reminder') }), /belong to Example review, round-2, not round-1/);
  await assert.rejects(buildRound(directory, 'round-1', { output, seed: decisions('round-1', 'round-1/ghost') }), /does not show: round-1\/ghost/);
  await assert.rejects(buildRound(directory, 'round-1', { output, seed: 'pasted nothing' }), /No ui-review decisions found/);
  const file = join(directory, 'decisions.txt');
  await writeFile(file, decisions('round-1', 'round-1/spacing'));
  const cli = join(process.cwd(), 'estack-capy/skills/ui-review/scripts/build-round.mjs');
  const built = spawnSync(process.execPath, [cli, directory, 'round-1', output, '--seed', file], { encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  const data = JSON.parse(/<script id="review-data" type="application\/json">(.*?)<\/script>/s.exec(await readFile(output, 'utf8'))[1]);
  assert.deepEqual(data.seed, { approved: ['round-1/spacing'], comments: {}, pins: {}, applies: {} });
  assert.equal(spawnSync(process.execPath, [cli, directory, 'round-1', output, '--seed'], { encoding: 'utf8' }).status, 1);
  assert.equal((await buildRound(directory, 'round-1', { output })).includes('"seed":null'), true);
}));


const picture = (width, height, paint) => {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels.set([...paint(x, y), 255], (y * width + x) * 4);
  return { width, height, pixels };
};
const ink = (x, y) => y >= 0 && y % 24 < 12 && x > 20 && x < 300 && (x * 7 + y * 3 + Math.floor(x / 37) * 11 + Math.floor(y / 24) * 5) % 5 < 2;
const page = (shift = 0, { banner = -1, edit } = {}) => picture(320, 240, (x, y) => {
  if (banner >= 0 && y >= banner && y < banner + shift) return [98, 72, 255];
  const source = banner >= 0 && y >= banner ? y - shift : y;
  if (edit && x >= edit.x && x < edit.x + edit.width && source >= edit.y && source < edit.y + edit.height) return [214, 73, 73];
  return ink(x, source) ? [30, 30, 30] : [255, 255, 255];
});
const covers = (region, box) => region.x <= box.x && region.y <= box.y && region.x + region.width >= box.x + box.width && region.y + region.height >= box.y + box.height;

test('the default threshold ignores recompression noise and still marks a subtle text colour change', () => {
  const jpeg = (image, quality) => decodeImage(Buffer.from(encodeJpeg({ width: image.width, height: image.height, data: image.pixels }, quality).data));
  const text = page();
  assert.equal(DEFAULTS.threshold, 32);
  assert.ok(diffImages(jpeg(text, 95), jpeg(text, 80), { threshold: 24 }).regions.length > 0, 'the old threshold marks recompression noise');
  assert.deepEqual(diffImages(jpeg(text, 95), jpeg(text, 80)).regions, []);
  const gray = value => picture(320, 240, (x, y) => x > 40 && x < 200 && y > 100 && y < 114 && ink(x, y) ? [value, value, value] : [255, 255, 255]);
  assert.equal(diffImages(gray(0x33), gray(0x55)).regions.length, 1);
});

test('content that only moved is not marked: an inserted banner marks the banner alone', () => {
  const { regions } = diffImages(page(), page(16, { banner: 40 }));
  assert.equal(regions.length, 1);
  assert.ok(covers(regions[0], { x: 0, y: 40, width: 320, height: 16 }) && regions[0].height <= 24, JSON.stringify(regions));
});

test('a removed banner marks where it was, and content pushed off the bottom stays unmarked', () => {
  const { regions } = diffImages(page(16, { banner: 40 }), page());
  assert.equal(regions.length, 1);
  assert.ok(covers(regions[0], { x: 0, y: 40, width: 320, height: 16 }) && regions[0].y + regions[0].height <= 64, JSON.stringify(regions));
});

test('a real change inside moved content is still marked', () => {
  const edit = { x: 120, y: 150, width: 40, height: 10 };
  const { regions } = diffImages(page(), page(16, { banner: 40, edit }));
  assert.equal(regions.length, 2, JSON.stringify(regions));
  assert.ok(covers(regions[1], { ...edit, y: edit.y + 16 }) && regions[1].height <= 32, JSON.stringify(regions));
});

test('a block that slid sideways without changing is not marked', () => {
  const card = offset => picture(320, 120, (x, y) => x >= 40 + offset && x < 140 + offset && y >= 30 && y < 90 && ink(x - offset + 40, y) ? [30, 30, 30] : [255, 255, 255]);
  assert.deepEqual(diffImages(card(0), card(24)).regions, []);
  assert.equal(diffImages(card(0), card(24), { threshold: 24 }).regions.length, 0);
});

test('the final doc rejects generic highlight labels and a round warns about them', () => withReview(c => {
  c.before.regions[0].label = 'Changed area 1';
  c.after.regions[0].label = 'Changed area 1';
}, async (run, directory, data) => {
  await run();
  await assert.rejects(buildRound(directory, undefined, { final: true, inline: true }), /Label gate: 1 highlight regions carry a generic label: round-1\/reminder: Changed area 1/);
  const output = join(directory, 'rounds/round-1/round-1.html');
  const { stderr } = await promisify(execFile)(process.execPath, [buildCli, directory, 'round-1', output]);
  assert.match(stderr, /Generic labels on 1 regions: round-1\/reminder: Changed area 1\. Curate the highlights/);
  for (const side of ['before', 'after']) data.rounds[0].comparisons[0][side].regions[0].label = 'Reminder beside the total';
  await writeFile(join(directory, 'review.json'), JSON.stringify(data));
  assert.match(await buildRound(directory, undefined, { final: true, inline: true }), /Final design/);
}));

test('a web item can say the other platform looks the same instead of needing a twin', () => withReview((c, d) => {
  d.coverage.items = [surface('checkout-desktop', 'desktop-web', { comparison: 'reminder', sameOnOtherPlatform: 'The checkout column is a single fixed-width card at both widths' })];
}, async run => assert.equal((await run()).coverage.inventory, 1)));

for (const [name, change, message] of [
  ['a same-on-other-platform declaration without a reason', d => { d.coverage.items = [surface('checkout-desktop', 'desktop-web', { comparison: 'reminder', sameOnOtherPlatform: ' ' })]; }, /sameOnOtherPlatform needs a desktop-web or mobile-web item and the reason/],
  ['a same-on-other-platform declaration on a native item', d => { d.coverage.items.push(surface('checkout-native', 'native', { uncovered: 'No simulator', sameOnOtherPlatform: 'Same' })); }, /sameOnOtherPlatform needs a desktop-web or mobile-web item/],
  ['a same-on-other-platform declaration beside a twin', d => { d.coverage.items[0].sameOnOtherPlatform = 'Looks the same'; }, /checkout-desktop says mobile-web looks the same but also has a mobile-web item/],
]) test('coverage rejects ' + name, () => withReview((c, d) => change(d, c), run => assert.rejects(run, message)));

const ACCORDION_KEY = 'ui-review-accordion:Example review:round-1';
const accordionHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const sections = () => [...document.querySelectorAll('#nav details')].map(details => [details.dataset.section, details.open]);
  const initial = sections();
  if (new URLSearchParams(location.search).get('phase') === 'toggle') {
    const [group, gaps] = document.querySelectorAll('#nav details');
    group.open = false;
    gaps.open = true;
  }
  await wait(100);
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify({ initial, sections: sections(), stored: localStorage.getItem('${ACCORDION_KEY}') });
  document.body.append(output);
})();
</script>`;

const accordionReview = (c, d) => {
  designReview(c, d);
  d.coverage.items.push(surface('receipt-native', 'native', { surface: 'Receipt', uncovered: 'No Mac with the iOS Simulator was online' }));
};

async function withAccordionPage(directory, before, check) {
  const page = join(directory, 'round.html');
  const html = await buildRound(directory, 'round-1', { output: page });
  await writeFile(page, html.replace('<script id="review-data"', before + '<script id="review-data"').replace('</body>', accordionHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try { await check(query => openRound(page, profile, query)); } finally { await rm(profile, { recursive: true, force: true }); }
}

test('the sidebar accordion state saves per review and round and survives a reload', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(accordionReview, async (run, directory) => withAccordionPage(directory, '', async open => {
  const toggled = await open('?phase=toggle');
  assert.deepEqual(toggled.initial, [['group:checkout', true], ['gaps', false]]);
  assert.deepEqual(JSON.parse(toggled.stored), { 'group:checkout': false, gaps: true });
  const reloaded = await open();
  assert.deepEqual(reloaded.initial, [['group:checkout', false], ['gaps', true]]);
})));

test('the sidebar accordion ignores corrupt or stale saved state', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, async () => {
  for (const value of ['{not json', '[]', '"open"', JSON.stringify({ 'group:checkout': 'closed' }), JSON.stringify({ 'group:ghost': false }), JSON.stringify({ 'group:checkout': false, 'group:gone': true })]) {
    await withReview(accordionReview, async (run, directory) => withAccordionPage(directory, '<script>localStorage.setItem(' + JSON.stringify(ACCORDION_KEY) + ', ' + JSON.stringify(value) + ')</script>', async open => {
      assert.deepEqual((await open()).initial, [['group:checkout', true], ['gaps', false]], value);
    }));
  }
});

const v1Paste = [
  'ui-review decisions v1',
  'review: Example review',
  'round: round-1',
  'item: round-1/reminder',
  'title: Request reminder',
  'decision: approved',
  'comment: move this lower above the listings',
  'item: round-1/spacing',
  'title: Card spacing',
  'decision: comment',
  'comment: Did we strip the discount badges?',
  '  ',
  '  keep the free shipping badge',
  'end',
  '',
].join('\n');

test('a v1 paste still parses into a fix list without a head check', () => {
  const data = review();
  data.coverage.head = 'c'.repeat(40);
  data.rounds[0].comparisons.push(comparison('spacing', { title: 'Card spacing' }));
  const parsed = parseDecisions(v1Paste);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.head, null);
  assert.equal(parsed.items[1].comment, 'Did we strip the discount badges?\n\nkeep the free shipping badge');
  assert.deepEqual(parsed.items.map(item => [item.applies, item.pins]), [[null, []], [null, []]]);
  const list = toFixList(parsed, data);
  assert.deepEqual(list.fixes.map(item => [item.id, item.requests, item.approvedOtherwise]), [['round-1/reminder', ['move this lower above the listings'], true], ['round-1/spacing', ['keep the free shipping badge'], false]]);
  assert.deepEqual(list.questions.map(item => item.text), ['Did we strip the discount badges?']);
  assert.throws(() => parseDecisions(v1Paste.replace('decision: approved', 'decision: approved\npin: 1 after 2,3')), /Unreadable decisions line: pin/);
});

const v2Review = () => {
  const data = review();
  data.rounds[0].comparisons.push(comparison('spacing', { title: 'Card spacing' }));
  data.rounds[0].comparisons[0].after.regions.push({ x: 24, y: 16, width: 4, height: 4, label: 'Footer link' });
  return data;
};
const v2Input = data => ({
  title: data.title, round: 'round-1', directory: '/tmp/reviews/example', head: data.coverage.head,
  items: [
    { id: 'round-1/reminder', title: 'Request reminder', approved: false, comment: 'Use the brand purple', applies: 'both platforms', pins: [
      { side: 'after', x: 26.4, y: 18, comment: 'Underline this link' },
      { side: 'before', x: 10, y: 6, comment: 'Why was this here?' },
      { side: 'after', x: 2, y: 2, comment: '' },
    ] },
    { id: 'round-1/spacing', title: 'Card spacing', approved: true, applies: 'everywhere' },
  ],
});

test('a v2 paste carries the directory, head, applies-to, and pins into the fix list', () => {
  const data = v2Review();
  const text = formatDecisions(v2Input(data));
  assert.match(text, /^ui-review decisions v2\nreview: Example review\nround: round-1\ndirectory: \/tmp\/reviews\/example\nhead: b{40}\n/);
  assert.match(text, /applies: both platforms\ncomment: Use the brand purple\npin: 1 after 26,18 Underline this link\npin: 2 before 10,6 Why was this here\?\npin: 3 after 2,2\n/);
  assert.doesNotMatch(text, /applies: everywhere/);
  const parsed = parseDecisions(text);
  assert.equal(parsed.version, 2);
  assert.deepEqual([parsed.directory, parsed.head], ['/tmp/reviews/example', 'b'.repeat(40)]);
  assert.deepEqual(parsed.items[0].pins, [
    { number: 1, side: 'after', x: 26, y: 18, unit: 'px', comment: 'Underline this link' },
    { number: 2, side: 'before', x: 10, y: 6, unit: 'px', comment: 'Why was this here?' },
    { number: 3, side: 'after', x: 2, y: 2, unit: 'px', comment: '' },
  ]);
  const list = toFixList(parsed, data);
  assert.equal(list.head, 'b'.repeat(40));
  const [fix] = list.fixes;
  assert.equal(fix.applies, 'both platforms');
  assert.deepEqual(fix.requests, ['Use the brand purple']);
  assert.deepEqual(fix.pins.map(pin => [pin.number, pin.side, pin.region, pin.requests]), [[1, 'after', 'Footer link', ['Underline this link']], [3, 'after', 'Reminder', []]]);
  assert.deepEqual(list.questions.map(item => [item.pin, item.region, item.text]), [[2, 'Reminder', 'Why was this here?']]);
  assert.deepEqual(list.approved.map(item => [item.id, item.applies]), [['round-1/spacing', null]]);
  const markdown = renderFixList(list);
  assert.match(markdown, /Head b{40}, review directory \/tmp\/reviews\/example/);
  assert.match(markdown, /1\. Request reminder \(round-1\/reminder, judgment, applies to both platforms\)\n   - Use the brand purple\n   - Pin 1, after at 26,18, near "Footer link": Underline this link\n   - Pin 3, after at 2,2, near "Reminder"\n/);
  assert.match(markdown, /pin 2 near "Reminder"\): "Why was this here\?"/);
});

test('a v2 paste maps percent pins and rejects a stale head, unknown applies-to, or a broken pin', () => {
  const data = v2Review();
  const text = formatDecisions(v2Input(data));
  const percent = parseDecisions(text.replace('pin: 1 after 26,18', 'pin: 1 after 81.25%,75%'));
  assert.deepEqual(toFixList(percent, data).fixes[0].pins[0], { number: 1, side: 'after', x: 81.25, y: 75, unit: 'percent', region: 'Footer link', requests: ['Underline this link'] });
  assert.throws(() => toFixList(parseDecisions(text.replace('head: ' + 'b'.repeat(40), 'head: ' + 'd'.repeat(40))), data), /made on head d{40}, but review\.json now names b{40}/);
  assert.throws(() => parseDecisions(text.replace('applies: both platforms', 'applies: some screens')), /Unknown applies-to/);
  assert.throws(() => parseDecisions(text.replace('pin: 3 after 2,2', 'pin: 3 middle 2,2')), /Unreadable pin/);
  assert.throws(() => parseDecisions(text.replace('pin: 3 after 2,2', 'pin: 3 after 2%,2')), /Unreadable pin/);
});

test('--seed carries v2 pins and applies-to into the page, converting percent to pixels', () => withReview(designReview, async (run, directory) => {
  const output = join(directory, 'round.html');
  const seed = formatDecisions({ title: 'Example review', round: 'round-1', directory, head: 'b'.repeat(40), items: [
    { id: 'round-1/reminder', title: 'Request reminder', approved: false, applies: 'this screen', pins: [{ side: 'after', x: 8, y: 6, comment: 'Bigger' }] },
  ] }).replace('pin: 1 after 8,6', 'pin: 1 after 50%,25%');
  const data = JSON.parse(/<script id="review-data" type="application\/json">(.*?)<\/script>/s.exec(await buildRound(directory, 'round-1', { output, seed }))[1]);
  assert.deepEqual(data.seed.pins, { 'round-1/reminder': [{ side: 'after', x: 16, y: 6, comment: 'Bigger' }] });
  assert.deepEqual(data.seed.applies, { 'round-1/reminder': 'this screen' });
  assert.equal(data.head, 'b'.repeat(40));
  assert.equal(data.directory, directory);
}));

const pinHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const phase = new URLSearchParams(location.search).get('phase');
  const result = {};
  await wait(300);
  const clickAt = (index, fx, fy) => {
    const img = el('pair').querySelectorAll('img')[index], box = img.getBoundingClientRect();
    img.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: box.left + box.width * fx, clientY: box.top + box.height * fy }));
  };
  const type = (node, text) => { node.value = text; node.dispatchEvent(new Event('input', { bubbles: true })); };
  const press = (name, options = {}, target = window) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }));
  const field = () => el('pair').querySelector('.bubble textarea');
  const shots = () => [...el('pair').querySelectorAll('.shot')];
  const counts = () => [pins.get(item().id).length, el('pins').querySelectorAll('li').length];
  result.startMode = { pinMode, checked: el('pin-mode').checked, cursor: getComputedStyle(shots()[0]).cursor };
  if (phase === 'pin') {
    clickAt(1, 0.25, 0.25);
    const opened = el('lightbox').querySelector('.shot');
    result.click = { open: !el('lightbox').hidden, side: opened.dataset.side, width: getComputedStyle(opened).width, transform: getComputedStyle(shots()[1].querySelector('.canvas')).transform, pins: counts(), bubble: !!field() };
    press('Escape');
    result.escape = el('lightbox').hidden;
    clickAt(0, 0.5, 0.5);
    result.before = el('lightbox').querySelector('.shot').dataset.side;
    el('lightbox').click();
    result.clickClose = el('lightbox').hidden;
    const toggle = el('pin-mode').closest('label');
    result.toggle = { next: toggle.nextElementSibling === el('approve').closest('label'), className: toggle.className, text: toggle.textContent };
    press('p');
    result.pinOn = { pinMode, checked: el('pin-mode').checked, cursor: getComputedStyle(shots()[0]).cursor };
    clickAt(1, 0.25, 0.25);
    const bubble = el('pair').querySelector('.bubble');
    result.focused = document.activeElement === field();
    result.bubble = { children: [...bubble.children].map(node => node.tagName), side: bubble.closest('.shot').dataset.side, flip: bubble.dataset.flip, inside: bubble.offsetLeft >= 0 && bubble.offsetLeft + bubble.offsetWidth <= bubble.closest('.shot').clientWidth, pins: counts(), lightbox: !el('lightbox').hidden };
    type(field(), 'Make this');
    press('Enter', { shiftKey: true }, field());
    result.shiftEnter = { open: !!field(), pins: counts() };
    type(field(), 'Make this bolder');
    press('Enter', {}, field());
    result.saved = { open: !!field(), pins: counts() };
    clickAt(0, 0.5, 0.5);
    press('Escape', {}, field());
    result.escaped = { open: !!field(), pins: counts(), pinMode };
    clickAt(0, 0.5, 0.5);
    document.querySelector('h2').click();
    result.outside = { open: !!field(), pins: counts() };
    clickAt(0, 0.5, 0.5);
    press('Enter', {}, field());
    clickAt(1, 0.9, 0.9);
    result.flipped = el('pair').querySelector('.bubble').dataset.flip;
    press('Enter', {}, field());
    el('pair').querySelector('.pin-dot[data-pin="0"]').click();
    result.reopened = { value: field().value, label: el('pair').querySelector('.bubble').getAttribute('aria-label'), pins: counts() };
    type(field(), 'Make this much bolder'); press('Escape', {}, field());
    result.editCancelled = pins.get(item().id)[0].comment;
    go(1); result.acrossItems = { pinMode, checked: el('pin-mode').checked }; go(0);
    result.lightbox = el('lightbox').hidden;
    el('pins').querySelector('[data-remove="2"]').click();
    el('applies').querySelector('[data-applies="both platforms"]').click();
    el('applies').querySelector('[data-applies="everywhere"]').click();
    el('applies').querySelector('[data-applies="everywhere"]').click();
    el('applies').querySelector('[data-applies="both platforms"]').click();
    let clipboard = null;
    navigator.clipboard.writeText = async text => { clipboard = text; };
    el('export').click(); await wait(50);
    result.exported = clipboard;
  }
  result.dots = [...el('pair').querySelectorAll('.shot')].map(shot => [...shot.querySelectorAll('.pin-dot')].map(dot => dot.textContent + '@' + dot.style.left + ',' + dot.style.top));
  result.pinList = [...el('pins').querySelectorAll('li')].map(li => li.querySelector('.side').textContent + ':' + li.querySelector('textarea').value);
  result.sideLabels = [...el('pins').querySelectorAll('.side')].map(node => node.innerText);
  result.pressed = [...el('applies').querySelectorAll('[aria-pressed="true"]')].map(button => button.dataset.applies);
  result.mark = document.querySelector('#nav a.row').dataset.mark || '';
  result.copyLabel = el('export').textContent;
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
})();
</script>`;

test('a click opens the full-size lightbox; in pin mode a click opens a bubble whose Enter saves a numbered pin, and pins and the applies-to chip export and survive a reload', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => {
  const page = join(directory, 'round.html');
  await writeFile(page, (await buildRound(directory, 'round-1', { output: page })).replace('</body>', pinHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const pinned = await openRound(page, profile, '?phase=pin');
    assert.deepEqual(pinned.startMode, { pinMode: false, checked: false, cursor: 'zoom-in' });
    assert.deepEqual(pinned.click, { open: true, side: '1', width: '32px', transform: 'none', pins: [0, 0], bubble: false });
    assert.equal(pinned.escape, true);
    assert.equal(pinned.before, '0');
    assert.equal(pinned.clickClose, true);
    assert.deepEqual(pinned.toggle, { next: true, className: 'looks-good', text: 'Pin mode' });
    assert.deepEqual(pinned.pinOn, { pinMode: true, checked: true, cursor: 'crosshair' });
    assert.equal(pinned.focused, true);
    assert.deepEqual(pinned.bubble, { children: ['TEXTAREA'], side: '1', flip: 'right', inside: true, pins: [0, 0], lightbox: false });
    assert.deepEqual(pinned.shiftEnter, { open: true, pins: [0, 0] });
    assert.deepEqual(pinned.saved, { open: false, pins: [1, 1] });
    assert.deepEqual(pinned.escaped, { open: false, pins: [1, 1], pinMode: true });
    assert.deepEqual(pinned.outside, { open: false, pins: [1, 1] });
    assert.equal(pinned.flipped, 'left');
    assert.deepEqual(pinned.reopened, { value: 'Make this bolder', label: 'Comment for pin 1', pins: [3, 3] });
    assert.equal(pinned.editCancelled, 'Make this bolder');
    assert.deepEqual(pinned.acrossItems, { pinMode: true, checked: true });
    assert.deepEqual(pinned.sideLabels, ['AFTER', 'BEFORE']);
    assert.equal(pinned.lightbox, true);
    assert.deepEqual(pinned.dots, [['2@50%,50%'], ['1@25%,25%']]);
    assert.deepEqual(pinned.pinList, ['after:Make this bolder', 'before:']);
    assert.deepEqual(pinned.pressed, ['both platforms']);
    assert.equal(pinned.mark, 'comment');
    assert.match(pinned.exported, /\nitem: round-1\/reminder\ntitle: Request reminder\ndecision: comment\napplies: both platforms\npin: 1 after 8,6 Make this bolder\npin: 2 before 16,12\nitem: /);
    const list = toFixList(parseDecisions(pinned.exported), JSON.parse(await readFile(join(directory, 'review.json'), 'utf8')));
    assert.deepEqual(list.fixes.map(fix => [fix.id, fix.applies, fix.pins.map(pin => [pin.number, pin.region, pin.requests])]), [['round-1/reminder', 'both platforms', [[1, 'Reminder', ['Make this bolder']], [2, 'Reminder', []]]]]);
    const reloaded = await openRound(page, profile);
    assert.deepEqual([reloaded.dots, reloaded.pinList, reloaded.pressed, reloaded.mark], [pinned.dots, pinned.pinList, pinned.pressed, 'comment']);
    assert.deepEqual(reloaded.startMode, { pinMode: false, checked: false, cursor: 'zoom-in' });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));

const earlierHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  await wait(200);
  const details = document.querySelector('#nav details[data-section="earlier"]');
  const rows = details ? [...details.querySelectorAll('.row')] : [];
  const result = { sections: [...document.querySelectorAll('#nav details')].map(node => [node.dataset.section, node.open]), main: !!document.querySelector('main .earlier, #earlier') };
  if (details) {
    result.summary = details.querySelector('summary').textContent;
    result.rows = rows.map(row => ({ state: row.dataset.state, mark: getComputedStyle(row.querySelector('.mark'), '::after').content, text: row.textContent, lines: row.querySelectorAll('span').length, clip: getComputedStyle(row.querySelector('span')).whiteSpace, href: row.getAttribute('href') }));
    rows[1].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    result.tip = el('tip').textContent;
    result.start = item().id;
    rows[0].click();
    await wait(100);
    result.jumped = item().id;
    if (new URLSearchParams(location.search).get('phase') === 'toggle') details.open = !details.open;
    await wait(100);
    result.stored = localStorage.getItem('ui-review-accordion:Example review:round-2');
  }
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
})();
</script>`;

const earlierReview = dispositions => (c, d) => {
  c.feedback = [{ source: 'thread', text: 'Move it under the total so it reads with the price', comparisonId: 'reminder', disposition: dispositions[0] }, { source: 'thread', text: 'Make the tap target bigger', comparisonId: 'reminder', disposition: dispositions[1] }];
  d.rounds.push({ id: 'round-2', label: 'Round 2', summary: 'Fixed reminder', comparisons: [comparison('banner', { title: 'Promo banner' }), comparison('reminder-2', { revises: 'reminder' })] });
};

async function withEarlierPage(directory, round, check) {
  const page = join(directory, round + '.html');
  await writeFile(page, (await buildRound(directory, round, { output: page })).replace('</body>', earlierHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try { await check(query => openRound(page, profile, query)); } finally { await rm(profile, { recursive: true, force: true }); }
}

test('earlier comments sit in a sidebar section that opens while any is open, links to the answer, and saves its state', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(earlierReview(['fixed', 'unresolved']), async (run, directory) => withEarlierPage(directory, 'round-2', async open => {
  const shown = await open('?phase=toggle');
  assert.deepEqual(shown.sections, [['group:checkout', true], ['earlier', true], ['gaps', false]]);
  assert.equal(shown.main, false);
  assert.equal(shown.summary, 'Earlier comments · 2 · 1 open');
  assert.deepEqual(shown.rows, [
    { state: 'fixed', mark: '"✓"', text: 'Move it under the total so it reads with the price', lines: 1, clip: 'nowrap', href: '#round-2%2Freminder-2' },
    { state: 'open', mark: '"!"', text: 'Make the tap target bigger', lines: 1, clip: 'nowrap', href: '#round-2%2Freminder-2' },
  ]);
  assert.equal(shown.tip, 'Make the tap target biggerRound 1 · Request reminder');
  assert.deepEqual([shown.start, shown.jumped], ['round-2/banner', 'round-2/reminder-2']);
  assert.equal(JSON.parse(shown.stored).earlier, false);
  assert.deepEqual((await open()).sections, [['group:checkout', true], ['earlier', false], ['gaps', false]]);
})));

test('earlier comments start collapsed when every one is fixed and do not render without any', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(earlierReview(['fixed', 'fixed']), async (run, directory) => {
  await withEarlierPage(directory, 'round-2', async open => {
    const shown = await open();
    assert.deepEqual(shown.sections, [['group:checkout', true], ['earlier', false], ['gaps', false]]);
    assert.equal(shown.summary, 'Earlier comments · 2');
  });
  await withEarlierPage(directory, 'round-1', async open => {
    assert.deepEqual(await open(), { sections: [['group:checkout', true], ['gaps', false]], main: false });
  });
}));

const fitHarness = String.raw`<style>::-webkit-scrollbar { width: 15px; height: 15px; background: #eee; }</style><script>
(() => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const box = node => node.getBoundingClientRect();
  const toPixels = (dot, img, side) => { const d = box(dot), i = box(img); return [(d.left + d.width / 2 - i.left) / i.width * side.width, (d.top + d.height / 2 - i.top) / i.height * side.height]; };
  const bubbleAt = () => {
    const node = el('pair').querySelector('.bubble'), shot = node.closest('.shot'), dot = shot.querySelector('.pin-dot[data-pin="0"]');
    return { gap: box(node).left - (box(dot).left + box(dot).width / 2), inside: node.offsetLeft >= 0 && node.offsetLeft + node.offsetWidth <= shot.clientWidth && node.offsetTop >= 0 && node.offsetTop + node.offsetHeight <= shot.clientHeight };
  };
  const measure = async () => {
    const result = { viewport: [innerWidth, innerHeight], items: {} };
    for (const index of [1, 0]) {
      go(index); await wait(50);
      const main = document.querySelector('main'), style = getComputedStyle(main), outer = box(main);
      const column = [outer.left + parseFloat(style.paddingLeft), outer.right - parseFloat(style.paddingRight)];
      const figures = [...el('pair').querySelectorAll('figure')].map(box);
      const sides = [item().before, item().after];
      const shots = [...el('pair').querySelectorAll('.shot')].map((shot, side) => {
        const frame = box(shot), img = box(shot.querySelector('img'));
        return { width: img.width, height: img.height, natural: [sides[side].width, sides[side].height], hug: [frame.width - img.width, frame.height - img.height], bottom: frame.bottom };
      });
      const probe = document.createElement('span'); probe.style.cssText = 'position: absolute; width: 80ch;'; el('item-explain').append(probe);
      const measureCh = box(probe).width; probe.remove();
      const dots = [...el('pair').querySelectorAll('.shot .pin-dot[data-pin]')].map(dot => ({ at: toPixels(dot, dot.closest('.shot').querySelector('img'), sides[Number(dot.closest('.shot').dataset.side)]), pin: pins.get(item().id)[Number(dot.dataset.pin)] }));
      let lightbox = null;
      if (dots.length) {
        document.querySelector('#pair [data-enlarge="1"]').click();
        const dot = el('lightbox').querySelector('.pin-dot');
        lightbox = { at: toPixels(dot, el('lightbox').querySelector('img'), sides[1]), width: box(el('lightbox').querySelector('img')).width, room: el('lightbox').clientWidth - 32 };
        el('lightbox').click();
      }
      result.items[item().variant] = { space: [box(document.querySelector('aside')).right, box(document.body).right], column, head: [box(document.querySelector('.head')).left, box(document.querySelector('.head')).right], comment: [box(el('comment')).left, box(el('comment')).right], figures: [figures[0].left, figures[figures.length - 1].right], shots, limit: innerHeight - box(document.querySelector('.bar')).height, explain: box(el('item-explain')).width, measureCh, dots, lightbox };
    }
    return result;
  };
  const steps = {
    measure,
    pin: async () => {
      el('pin-mode').click();
      const img = el('pair').querySelectorAll('img')[1], frame = box(img);
      img.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: frame.left + frame.width * 0.3, clientY: frame.top + frame.height * 0.4 }));
      el('pair').querySelector('.bubble textarea').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      el('pin-mode').click();
      return pins.get(item().id)[0];
    },
    open: async () => { el('pair').querySelector('.pin-dot[data-pin="0"]').click(); await wait(50); return bubbleAt(); },
    bubble: async () => bubbleAt(),
  };
  window.addEventListener('message', async event => parent.postMessage(await steps[event.data](), '*'));
})();
</script>`;

const fitFrame = String.raw`<!doctype html><body style="margin: 0"><iframe id="frame" src="round.html" style="border: 0; width: 1280px; height: 1440px"></iframe><script>
const frame = document.getElementById('frame');
const ask = step => new Promise(done => { addEventListener('message', event => done(event.data), { once: true }); frame.contentWindow.postMessage(step, '*'); });
const size = width => new Promise(done => { frame.style.width = width + 'px'; setTimeout(done, 300); });
frame.onload = async () => {
  await new Promise(done => setTimeout(done, 300));
  const result = { pin: await ask('pin'), widths: {} };
  for (const width of [1280, 1920, 3440]) { await size(width); result.widths[width] = await ask('measure'); }
  result.opened = await ask('open');
  await size(1280);
  result.resized = await ask('bubble');
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
};
</script></body>`;

const fitReview = (c, d) => {
  const desktop = capture => ({ ...capture, viewport: { width: 1440, height: 900, deviceScaleFactor: 1 } });
  const phone = capture => ({ ...capture, viewport: { width: 390, height: 844, deviceScaleFactor: 1 } });
  for (const side of ['before', 'after']) Object.assign(c[side], { src: 'captures/desktop-' + side + '.png', width: 1440, height: 900, capture: desktop(c[side].capture) });
  const mobile = comparison('phone', { title: 'Reminder on a phone', variant: 'mobile 390' });
  for (const side of ['before', 'after']) Object.assign(mobile[side], { src: 'captures/phone-' + side + '.png', width: 390, height: 844, capture: phone(mobile[side].capture) });
  d.rounds[0].comparisons.push(mobile);
  d.coverage.items[1] = surface('checkout-mobile', 'mobile-web', { comparison: 'phone' });
};

test('the column centers beside the sidebar and each pair scales to fill it at 1280, 1920, and 3440, with pins, the bubble, and the lightbox in place through a resize', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(fitReview, async (run, directory, data) => {
  const shades = { before: [230, 236, 255], after: [255, 236, 214] };
  for (const [name, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]]) for (const side of ['before', 'after']) {
    const bytes = encodePng(width, height, screen([{ x: 8, y: 4, width: 8, height: 8, color: [20, 20, 20] }, { x: 0, y: 0, width, height, color: shades[side] }])(width, height));
    await writeFile(join(directory, 'captures/' + name + '-' + side + '.png'), bytes);
    for (const c of data.rounds[0].comparisons.filter(entry => (entry.id === 'phone') === (name === 'phone'))) c[side].sha256 = sha256(bytes);
  }
  await writeFile(join(directory, 'review.json'), JSON.stringify(data));
  const page = join(directory, 'round.html');
  await writeFile(page, (await buildRound(directory, 'round-1', { output: page })).replace('</body>', fitHarness + '</body>'));
  await writeFile(join(directory, 'frame.html'), fitFrame);
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const result = await openRound(join(directory, 'frame.html'), profile);
    const near = (actual, expected, tolerance, message) => assert.ok(Math.abs(actual - expected) <= tolerance, message + ': ' + actual + ' vs ' + expected);
    assert.equal(result.pin.side, 'after');
    for (const [width, measured] of Object.entries(result.widths)) {
      assert.deepEqual(measured.viewport, [Number(width), 1440]);
      for (const [variant, shown] of Object.entries(measured.items)) {
        const at = width + ' ' + variant;
        near(shown.column[0] - shown.space[0], shown.space[1] - shown.column[1], 1, at + ' column centered beside the sidebar');
        near(shown.head[0], shown.column[0], 1, at + ' header starts with the column');
        near(shown.head[1], shown.column[1], 1, at + ' header ends with the column');
        near(shown.comment[0], shown.column[0], 1, at + ' comments start with the column');
        near(shown.comment[1], shown.column[1], 1, at + ' comments end with the column');
        near(shown.figures[0] - shown.column[0], shown.column[1] - shown.figures[1], 1, at + ' pair centered in the column');
        assert.ok(shown.explain <= shown.measureCh + 1, at + ' summary stays within 80ch');
        const [before, after] = shown.shots;
        near(before.width, after.width, 0.5, at + ' paired widths');
        near(before.height, after.height, 0.5, at + ' paired heights');
        for (const shot of shown.shots) {
          near(shot.width / shot.height, shot.natural[0] / shot.natural[1], 0.01, at + ' aspect ratio');
          assert.deepEqual(shot.hug.map(Math.round), [4, 4], at + ' frame hugs the image');
          assert.ok(shot.bottom <= shown.limit, at + ' shot ends above the bottom bar');
        }
        if (variant === 'desktop') {
          near(before.width * 2 + 8 + 16, shown.column[1] - shown.column[0], 2, at + ' desktop pair fills the column');
          for (const dot of shown.dots) { near(dot.at[0], dot.pin.x, 1, at + ' pin x'); near(dot.at[1], dot.pin.y, 1, at + ' pin y'); }
          assert.equal(shown.dots.length, 1);
          near(shown.lightbox.at[0], result.pin.x, 1, at + ' lightbox pin x');
          near(shown.lightbox.at[1], result.pin.y, 1, at + ' lightbox pin y');
          near(shown.lightbox.width, Math.min(1440, shown.lightbox.room) - 4, 1, at + ' lightbox width');
        }
      }
    }
    assert.ok(result.widths[3440].items.desktop.shots[0].width > 1400, 'a desktop pair at 3440 is far wider than 400px');
    assert.ok(result.widths[3440].items['mobile 390'].shots[0].height > 1000, 'a phone pair at 3440 uses the height');
    for (const placed of [result.opened, result.resized]) { assert.equal(placed.inside, true); near(placed.gap, 16, 1, 'bubble beside its pin'); }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));

const orderHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const key = name => window.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
  const aside = document.querySelector('aside');
  const visible = () => { const row = el('nav').querySelector('[aria-current]').getBoundingClientRect(), box = aside.getBoundingClientRect(); return row.top >= box.top - 1 && row.bottom <= box.bottom + 1; };
  const walk = async (count, press, delay = 0) => { const seen = [item().id], shown = [visible()]; for (let n = 0; n < count; n++) { press(); await wait(delay); seen.push(item().id); shown.push(visible()); } return { seen, shown }; };
  await wait(200);
  const result = { rows: [...el('nav').querySelectorAll('a.row')].map(row => data.items[Number(row.dataset.index)].id), items: data.items.map(entry => entry.id), start: item().id };
  const total = result.rows.length;
  result.approve = await walk(total, () => key('a'), 250);
  go(Number(el('nav').querySelector('a.row').dataset.index));
  result.right = await walk(total, () => key('ArrowRight'));
  result.left = await walk(total, () => key('ArrowLeft'));
  result.next = await walk(total, () => el('next').click());
  result.prev = await walk(total, () => el('prev').click());
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
})();
</script>`;

const interleavedReview = (c, d) => {
  d.issues = ['alpha', 'beta', 'gamma'].map(id => ({ id, title: id[0].toUpperCase() + id.slice(1), kind: 'feature' }));
  d.rounds[0].comparisons = Array.from({ length: 36 }, (_, n) => comparison('c' + n, { issueId: d.issues[n % 3].id, title: 'Comparison ' + n, variant: n % 2 ? 'mobile 390' : 'desktop' }));
  d.coverage.items = d.rounds[0].comparisons.map(entry => surface('surface-' + entry.id, entry.variant === 'desktop' ? 'desktop-web' : 'mobile-web', { comparison: entry.id }));
};

test('A, Next, Previous, and the arrow keys walk the sidebar top to bottom across groups, keep the current row in view, and stop at the ends', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(interleavedReview, async (run, directory) => {
  const page = join(directory, 'round.html');
  await writeFile(page, (await buildRound(directory, 'round-1', { output: page })).replace('</body>', orderHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const result = await openRound(page, profile);
    const sidebar = [0, 1, 2].flatMap(group => Array.from({ length: 12 }, (_, n) => 'round-1/c' + (n * 3 + group)));
    assert.deepEqual(result.rows, sidebar);
    assert.notDeepEqual(result.items, sidebar);
    assert.equal(result.start, sidebar[0]);
    const last = sidebar[sidebar.length - 1];
    assert.deepEqual(result.approve.seen, [...sidebar, last]);
    assert.deepEqual(result.right.seen, [...sidebar, last]);
    assert.deepEqual(result.left.seen, [...[...sidebar].reverse(), sidebar[0]]);
    assert.deepEqual(result.next.seen, [...sidebar, last]);
    assert.deepEqual(result.prev.seen, [...[...sidebar].reverse(), sidebar[0]]);
    for (const walk of ['approve', 'right', 'left']) assert.ok(result[walk].shown.every(Boolean), walk + ' keeps the current row in view');
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));

const keyHarness = String.raw`<script>
(async () => {
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const pressP = () => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true, cancelable: true }));
  const toggles = () => { const before = pinMode; pressP(); const after = pinMode; if (after !== before) setPinMode(before); return { toggled: after !== before, focus: document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : '') }; };
  await wait(200);
  const result = { hints: ['pin-mode', 'approve'].map(id => getComputedStyle(el(id).closest('label').querySelector('span'), '::after').content) };
  result.start = toggles();
  el('approve').focus(); el('approve').click(); result.approve = toggles(); await wait(250); result.approveLater = toggles();
  const row = el('nav').querySelector('a.row'); row.focus(); row.click(); result.row = toggles();
  const enlarge = document.querySelector('#pair [data-enlarge="0"]'); enlarge.focus(); enlarge.click(); result.inLightbox = toggles();
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); result.escaped = toggles();
  enlarge.focus(); enlarge.click(); el('lightbox').click(); result.clicked = toggles();
  el('pin-mode').focus(); result.checkbox = toggles();
  el('next').focus(); result.button = toggles();
  el('comment').focus(); result.comment = toggles(); el('comment').blur();
  const output = document.createElement('output');
  output.id = 'results';
  output.textContent = JSON.stringify(result);
  document.body.append(output);
})();
</script>`;

test('P toggles Pin mode after Looks good, a sidebar row, the lightbox, or a focused control, never inside a text field, and both toggles show their key', { skip: !chrome && 'no Chrome found; set CHROME_PATH' }, () => withReview(designReview, async (run, directory) => {
  const page = join(directory, 'round.html');
  await writeFile(page, (await buildRound(directory, 'round-1', { output: page })).replace('</body>', keyHarness + '</body>'));
  const profile = await mkdtemp(join(tmpdir(), 'ui-review-chrome-'));
  try {
    const result = await openRound(page, profile);
    assert.deepEqual(result.hints, ['"P"', '"A"']);
    for (const state of ['start', 'approve', 'approveLater', 'row', 'escaped', 'clicked', 'checkbox', 'button']) assert.equal(result[state].toggled, true, 'P after ' + state + ' with focus on ' + result[state].focus);
    assert.equal(result.inLightbox.toggled, false);
    assert.deepEqual(result.comment, { toggled: false, focus: 'TEXTAREA#comment' });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}));
