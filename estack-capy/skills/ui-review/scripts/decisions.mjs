import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { coverageSummary } from './coverage.mjs';

export const HEADER = 'ui-review decisions v2';
const HEADERS = ['ui-review decisions v1', HEADER];
export const APPLIES = ['this screen', 'both platforms', 'everywhere'];

export function formatDecisions(input) {
  const single = value => String(value || '').replace(/\s+/g, ' ').trim();
  const lines = ['ui-review decisions v2', 'review: ' + single(input.title), 'round: ' + single(input.round), 'directory: ' + single(input.directory), 'head: ' + single(input.head)];
  const block = (key, value) => {
    const parts = String(value || '').replace(/\r\n?/g, '\n').trim().split('\n');
    if (!parts[0]) return;
    lines.push(key + ': ' + parts[0]);
    for (const part of parts.slice(1)) lines.push('  ' + part);
  };
  for (const item of input.items) {
    const comment = String(item.comment || '').trim();
    const pins = item.pins || [];
    lines.push('item: ' + single(item.id), 'title: ' + single(item.title), 'decision: ' + (item.approved ? 'approved' : comment || pins.length ? 'comment' : 'no-response'));
    if (item.applies && (comment || pins.length)) lines.push('applies: ' + item.applies);
    block('comment', comment);
    pins.forEach((pin, index) => {
      const at = (index + 1) + ' ' + pin.side + ' ' + Math.round(pin.x) + ',' + Math.round(pin.y);
      const text = String(pin.comment || '').trim();
      if (text) block('pin', at + ' ' + text);
      else lines.push('pin: ' + at);
    });
  }
  block('general', input.general);
  lines.push('end');
  return lines.join('\n') + '\n';
}

export function parseDecisions(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const start = lines.findIndex(line => HEADERS.includes(line.trim()));
  if (start < 0) throw new Error('No ui-review decisions found. Paste the full text from "Copy all decisions".');
  const version = HEADERS.indexOf(lines[start].trim()) + 1;
  const result = { version, review: null, round: null, directory: null, head: null, items: [], general: [] };
  const keys = version === 1 ? 'review|round|item|title|decision|comment|general|end' : 'review|round|directory|head|item|title|decision|applies|comment|pin|general|end';
  const pattern = new RegExp('^(' + keys + ')(?::\\s?(.*))?$');
  let item = null, open = null, ended = false;
  for (const line of lines.slice(start + 1)) {
    const key = pattern.exec(line.trimEnd());
    if (!key || (key[1] !== 'end' && key[2] === undefined)) {
      if (open && (line.startsWith('  ') || !line.trim())) { open.push(line.slice(2)); continue; }
      if (!line.trim()) continue;
      throw new Error('Unreadable decisions line: ' + line);
    }
    const [, name, value = ''] = key;
    open = null;
    if (name === 'end') { ended = true; break; }
    if (['review', 'round', 'directory', 'head'].includes(name)) result[name] = value.trim();
    else if (name === 'item') { item = { id: value.trim(), title: '', decision: null, applies: null, comment: '', pins: [] }; result.items.push(item); }
    else if (name === 'general') { result.general.push(value); open = result.general; }
    else {
      if (!item) throw new Error(name + ' appears before any item');
      if (name === 'title') item.title = value.trim();
      else if (name === 'decision') {
        if (!['approved', 'comment', 'no-response'].includes(value.trim())) throw new Error('Unknown decision: ' + value);
        item.decision = value.trim();
      } else if (name === 'applies') {
        if (!APPLIES.includes(value.trim())) throw new Error('Unknown applies-to: ' + value);
        item.applies = value.trim();
      } else if (name === 'pin') {
        const pin = /^(\d+) (before|after) (\d+(?:\.\d+)?)(%?),(\d+(?:\.\d+)?)(%?)(?: (.*))?$/.exec(value.trim());
        if (!pin || pin[4] !== pin[6]) throw new Error('Unreadable pin for ' + item.id + ': ' + value);
        const entry = { number: Number(pin[1]), side: pin[2], x: Number(pin[3]), y: Number(pin[5]), unit: pin[4] ? 'percent' : 'px', lines: [pin[7] || ''] };
        item.pins.push(entry);
        open = entry.lines;
      } else { item.lines = [value]; open = item.lines; }
    }
  }
  if (!ended) throw new Error('The decisions text is cut off (no "end" line). Copy all decisions again and paste the whole text.');
  for (const entry of result.items) {
    if (!entry.decision) throw new Error('Missing decision for ' + entry.id);
    entry.comment = (entry.lines || []).join('\n').trim();
    delete entry.lines;
    for (const pin of entry.pins) { pin.comment = pin.lines.join('\n').trim(); delete pin.lines; }
  }
  result.general = result.general.join('\n').trim();
  return result;
}

const requests = comment => comment.split('\n').map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean);

export function nearestRegion(side, pin) {
  if (!side?.regions?.length) return null;
  const x = pin.unit === 'percent' ? pin.x / 100 * side.width : pin.x, y = pin.unit === 'percent' ? pin.y / 100 * side.height : pin.y;
  const distance = region => Math.hypot(Math.max(region.x - x, 0, x - region.x - region.width), Math.max(region.y - y, 0, y - region.y - region.height));
  return side.regions.reduce((best, region) => distance(region) < distance(best) ? region : best).label;
}

export function toFixList(parsed, review) {
  const round = review.rounds.find(candidate => candidate.id === parsed.round);
  if (!round) throw new Error('Unknown round: ' + parsed.round);
  if (parsed.review !== review.title.replace(/\s+/g, ' ').trim()) throw new Error('These decisions belong to another review: ' + parsed.review);
  if (parsed.head && parsed.head !== review.coverage?.head) throw new Error('These decisions were made on head ' + parsed.head + ', but review.json now names ' + review.coverage?.head + '. Rebuild the round on the current head or read them against the review that matches.');
  const comparisons = new Map(round.comparisons.filter(comparison => !comparison.archived).map(comparison => [round.id + '/' + comparison.id, comparison]));
  const fixList = { review: parsed.review, round: parsed.round, version: parsed.version, directory: parsed.directory, head: parsed.head, approved: [], implicitlyApproved: [], fixes: [], questions: [], pending: [], missing: [], general: parsed.general ? requests(parsed.general) : [], coverage: coverageSummary(review) };
  const seen = new Set();
  for (const item of parsed.items) {
    const comparison = comparisons.get(item.id);
    if (!comparison) throw new Error('Unknown item for ' + parsed.round + ': ' + item.id);
    if (seen.has(item.id)) throw new Error('Duplicate item: ' + item.id);
    seen.add(item.id);
    const entry = { id: item.id, title: comparison.title, tier: comparison.tier, applies: item.applies };
    const all = requests(item.comment);
    const pins = item.pins.map(pin => ({ number: pin.number, side: pin.side, x: pin.x, y: pin.y, unit: pin.unit, region: nearestRegion(comparison[pin.side], pin), requests: requests(pin.comment) }));
    const questions = [...all.filter(request => request.endsWith('?')).map(text => ({ ...entry, text })),
      ...pins.flatMap(pin => pin.requests.filter(request => request.endsWith('?')).map(text => ({ ...entry, pin: pin.number, region: pin.region, text })))];
    const fixes = all.filter(request => !request.endsWith('?'));
    const pinFixes = pins.map(pin => ({ ...pin, requests: pin.requests.filter(request => !request.endsWith('?')) })).filter(pin => pin.requests.length || !questions.some(question => question.pin === pin.number));
    fixList.questions.push(...questions);
    if (fixes.length || pinFixes.length) fixList.fixes.push({ ...entry, requests: fixes, pins: pinFixes, comment: item.comment, approvedOtherwise: item.decision === 'approved' });
    else if (item.decision === 'approved') fixList.approved.push(entry);
    else if (questions.length) fixList.pending.push(entry);
    else fixList.implicitlyApproved.push(entry);
  }
  for (const [id, comparison] of comparisons) if (!seen.has(id)) fixList.missing.push({ id, title: comparison.title, tier: comparison.tier });
  return fixList;
}

export function renderFixList(list) {
  const lines = ['# Fix list: ' + list.review + ', ' + list.round, ''];
  if (list.head) lines.push('Head ' + list.head + ', review directory ' + list.directory, '');
  const applies = item => item.applies ? ', applies to ' + item.applies : '';
  const pinLine = pin => 'Pin ' + pin.number + ', ' + pin.side + ' at ' + pin.x + (pin.unit === 'percent' ? '%' : '') + ',' + pin.y + (pin.unit === 'percent' ? '%' : '') + (pin.region ? ', near "' + pin.region + '"' : ', no highlight on that side');
  const section = (title, items, render) => { if (!items.length) return; lines.push('## ' + title, ''); items.forEach((item, index) => lines.push(render(item, index))); lines.push(''); };
  section('Fixes', list.fixes, (item, index) => (index + 1) + '. ' + item.title + ' (' + item.id + ', ' + item.tier + applies(item) + (item.approvedOtherwise ? ', approved apart from this' : '') + ')\n' + [...item.requests, ...item.pins.map(pin => pinLine(pin) + (pin.requests.length ? ': ' + pin.requests.join(' / ') : ''))].map(request => '   - ' + request).join('\n'));
  section('General requests', list.general, (item, index) => (index + 1) + '. ' + item);
  section('Questions to answer in the thread', list.questions, item => '- ' + item.title + ' (' + item.id + applies(item) + (item.pin ? ', pin ' + item.pin + (item.region ? ' near "' + item.region + '"' : '') : '') + '): "' + item.text + '"');
  section('Waiting on an answer', list.pending, item => '- ' + item.title + ' (' + item.id + ')');
  section('Approved', list.approved, item => '- ' + item.title + ' (' + item.id + ')');
  section('Approved without comment (no response after review)', list.implicitlyApproved, item => '- ' + item.title + ' (' + item.id + ')');
  section('Missing from the paste (not approved)', list.missing, item => '- ' + item.title + ' (' + item.id + ')');
  const { coverage } = list;
  lines.push('## Coverage', '', coverage.captured + ' of ' + coverage.inventory + ' inventory items captured, ' + coverage.waived + ' waived, ' + coverage.uncovered + ' uncovered.' + (coverage.uncovered ? ' Not final until each is captured or waived.' : ''), '');
  for (const gap of coverage.gaps) lines.push('- ' + gap.status + ': ' + gap.title + ' (' + gap.id + ', ' + gap.platform + '): ' + gap.reason + (gap.waiver ? ' Waived by ' + gap.waiver.by + ': "' + gap.waiver.quote + '"' : ''));
  return lines.join('\n').trimEnd() + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [directory, file, flag] = process.argv.slice(2);
  try {
    if (!directory || !file) throw new Error('Usage: decisions.mjs <review-directory> <decisions-file | -> [--markdown]');
    const text = file === '-' ? await new Response(process.stdin).text() : await readFile(file, 'utf8');
    const review = JSON.parse(await readFile(join(directory, 'review.json'), 'utf8'));
    const list = toFixList(parseDecisions(text), review);
    console.log(flag === '--markdown' ? renderFixList(list) : JSON.stringify(list, null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
