#!/usr/bin/env node
// Checks a PR body, and optionally its title and branch, against pr-template.md.
// Identical copies live in estack and airgoods-mode; change them together.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SECTIONS = ['Links', 'Summary', 'Risk', 'Evidence', 'Follow-ups'];
const DIAGRAM_SUBSECTION = 'How it works';
const RISK_LINE = /^(🟢 Low|🟡 Medium|🔴 High)\b/u;
const CONFIDENCE_LINE = /^Confidence:\s*(\d+(?:\.\d+)?)%\.?$/i;
const LIST_MARKER = /^(?:[-*+]|\d+[.)])\s+/;
const PREFIXES = ['feat', 'fix', 'tech', 'refactor', 'maintenance'];
const SQL_FENCE = /^\s*(```|~~~)\s*(sql|psql|pgsql|plpgsql|postgres|postgresql|mysql|sqlite)\b/im;
const ABBREVIATIONS = /\b(e\.g|i\.e|etc|vs|approx|incl)\./gi;
const CAPY_BADGE = /\n*<!-- capy-badge:start -->\n<a href="https:\/\/capy\.ai\/thread\/jam_[0-9A-Z]{26}"><picture><source media="\(prefers-color-scheme: dark\)" srcset="https:\/\/capy\.ai\/badge\/([a-z]+)-dark\.svg"><source media="\(prefers-color-scheme: light\)" srcset="https:\/\/capy\.ai\/badge\/\1-light\.svg"><img alt="Open in Capy" src="https:\/\/capy\.ai\/badge\/\1-light\.svg"><\/picture><\/a>\n<!-- capy-badge:end -->\s*$/;

function stripFences(text) {
  return text.replace(/^\s*(```|~~~)[^\n]*\n[\s\S]*?^\s*\1\s*$/gm, '');
}

function sections(body, level = 2) {
  const found = [];
  const lines = body.split('\n');
  const pattern = new RegExp(`^#{${level}}\\s+(.+?)\\s*#*\\s*$`);
  let fence = null;
  lines.forEach((line, index) => {
    const marker = line.match(/^\s*(```|~~~)/);
    if (marker) fence = fence === marker[1] ? null : fence ?? marker[1];
    const heading = !fence && line.match(pattern);
    if (heading) found.push({ name: heading[1], line: index });
  });
  return found.map((section, i) => ({
    name: section.name,
    start: section.line,
    content: lines.slice(section.line + 1, found[i + 1]?.line ?? lines.length).join('\n'),
  }));
}

function countSentences(text) {
  const prose = stripFences(text)
    .replace(/`[^`\n]*`/g, 'code')
    .replace(/!?\[([^\]\n]*)\]\([^)\n]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, 'link')
    .replace(ABBREVIATIONS, '$1')
    .replace(/(\d)\.(\d)/g, '$1$2')
    .split('\n')
    .map(line => line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
    .join('\n');
  return prose.split(/(?<=[.!?])["')\]]*(?:\s+|$)|\n/).filter(part => /[\p{L}\p{N}]/u.test(part)).length;
}

function nonBlankLines(content) {
  return content.split('\n').map(line => line.trim()).filter(Boolean);
}

function checkDiagram(evidence, errors) {
  const subsections = sections(evidence, 3);
  const diagram = subsections.find(section => section.name === DIAGRAM_SUBSECTION);
  if (!diagram) {
    errors.push(`Evidence needs a "### ${DIAGRAM_SUBSECTION}" subsection: a mermaid diagram, or "none"`);
    return;
  }
  const design = subsections.find(section => section.name === 'Design');
  if (design && design.start > diagram.start) errors.push(`"### Design" goes before "### ${DIAGRAM_SUBSECTION}"`);
  const text = diagram.content.trim();
  const mermaid = text.match(/^\s*(```|~~~)\s*mermaid\b[^\n]*\n([\s\S]*?)^\s*\1\s*$/im);
  if (/^none\.?$/i.test(text)) return;
  const source = mermaid?.[2].trim();
  if (!source) {
    errors.push(`"### ${DIAGRAM_SUBSECTION}" must hold a mermaid diagram or "none"`);
    return;
  }
  for (const name of ['Before', 'After']) {
    const subgraph = new RegExp(`^\\s*subgraph\\s+(?:"?${name}"?|[\\w-]+\\s*\\[\\s*"?${name}"?\\s*\\])\\s*;?\\s*$`, 'm');
    if (!subgraph.test(source)) errors.push(`"### ${DIAGRAM_SUBSECTION}" needs a subgraph named "${name}": one diagram with Before and After side by side`);
  }
  const classes = [...source.matchAll(/^\s*classDef\s+([\w-]+)/gm)].map(match => match[1]);
  const applied = classes.some(name => new RegExp(`:::${name}\\b|^\\s*class\\s+[\\w-]+(?:\\s*,\\s*[\\w-]+)*\\s+${name}\\s*;?\\s*$`, 'm').test(source));
  if (!applied) errors.push(`"### ${DIAGRAM_SUBSECTION}" must highlight the changed steps: a classDef applied with "class" or ":::"`);
}

function checkRisk(content, errors) {
  const lines = nonBlankLines(content).map(line => line.replace(LIST_MARKER, '').trim());
  if (!RISK_LINE.test(lines[0] ?? '')) {
    errors.push('Risk must start with 🟢 Low, 🟡 Medium, or 🔴 High, then why');
    return;
  }
  const confidence = lines[1]?.match(CONFIDENCE_LINE);
  if (!confidence) {
    const elsewhere = lines.slice(2).some(line => CONFIDENCE_LINE.test(line));
    errors.push(elsewhere
      ? 'Risk: the "Confidence: NN%" line must come directly after the level line'
      : 'Risk needs a "Confidence: NN%" line directly after the level line');
    return;
  }
  if (Number(confidence[1]) > 100) errors.push(`Risk: confidence must be between 0% and 100%; found ${confidence[1]}%`);
  if (!/[\p{L}\p{N}]/u.test(lines[2] ?? '')) errors.push('Risk needs one line after the confidence line on why it is that confident');
}

function checkLinks(lines, errors) {
  const labels = ['Linear', 'Slack', 'Capy'];
  const seen = lines.map(line => line.match(/^([A-Za-z]+):/)?.[1]);
  if (lines.length !== 3 || seen.join() !== labels.join()) {
    errors.push(`Links: expected exactly three lines labeled ${labels.join(', ')} in that order; found ${seen.map(label => label ?? '?').join(', ') || 'nothing'}`);
    return;
  }
  const [linear, slack, capy] = lines.map(line => line.replace(/^[A-Za-z]+:\s*/, ''));
  if (linear !== 'none' && !/^\[[A-Z]+-\d+ \S[^\]]*\]\(https?:\/\/[^)\s]+\)$/.test(linear)) {
    errors.push('Links: Linear must be "none" or "[AIR-123 Issue title](url)"');
  }
  for (const [label, value] of [['Slack', slack], ['Capy', capy]]) {
    if (value !== 'none' && !/https?:\/\/\S+/.test(value)) errors.push(`Links: ${label} must be a link or "none"`);
  }
}

export function checkPrBody(raw) {
  const body = raw.replace(/\r\n?/g, '\n').replace(CAPY_BADGE, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const errors = [];
  if (SQL_FENCE.test(body)) errors.push('Body contains a SQL code block; SQL belongs on the issue, never in the PR');

  const found = sections(body);
  const firstContent = body.split('\n').findIndex(line => line.trim());
  const links = found.find(section => section.name === 'Links');
  if (!links) errors.push('Links section is missing');
  else if (links.start !== firstContent) errors.push('Links section must come first');
  else checkLinks(nonBlankLines(links.content), errors);

  for (const name of SECTIONS.slice(1)) {
    const section = found.find(candidate => candidate.name === name);
    if (!section) errors.push(`${name} section is missing`);
    else if (!section.content.replace(/<details[\s\S]*$/i, '').trim()) errors.push(`${name} section is empty; write "none" if there is nothing`);
  }
  const unknown = found.filter(section => !SECTIONS.includes(section.name) && section.name !== 'Verification');
  for (const section of unknown) errors.push(`Unknown section "## ${section.name}"; use the template's sections (subsections use ###)`);
  const order = found.filter(section => SECTIONS.includes(section.name)).map(section => section.name);
  if (order.join() !== SECTIONS.filter(name => order.includes(name)).join()) {
    errors.push(`Sections are out of order: ${order.join(', ')}; expected ${SECTIONS.join(', ')}`);
  }

  const summary = found.find(section => section.name === 'Summary');
  if (summary) {
    const count = countSentences(summary.content);
    if (count > 5) errors.push(`Summary has ${count} sentences; the limit is 5`);
  }

  const risk = found.find(section => section.name === 'Risk');
  if (risk) checkRisk(risk.content, errors);

  const evidence = found.find(section => section.name === 'Evidence');
  if (evidence) checkDiagram(evidence.content.replace(/<details[\s\S]*$/i, ''), errors);

  const verification = body.match(/<details(\s[^>]*)?>\s*<summary>\s*(?:<b>|\*\*)?\s*Verification\s*(?:<\/b>|\*\*)?\s*<\/summary>([\s\S]*?)<\/details>\s*$/i);
  if (!/<summary>\s*(?:<b>|\*\*)?\s*Verification/i.test(body)) {
    errors.push('Verification block is missing; add <details><summary>Verification</summary>...</details> at the bottom');
  } else if (!verification) {
    errors.push('Verification must be a <details> block with <summary>Verification</summary>, closed with </details>, at the very bottom');
  } else {
    if (/\bopen\b/i.test(verification[1] ?? '')) errors.push('Verification <details> must be closed (remove "open")');
    if (!verification[2].trim()) errors.push('Verification block is empty');
  }
  if (/^##\s+Verification\b/m.test(stripFences(body))) errors.push('Verification goes in the <details> block, not a ## heading');
  return errors;
}

export function checkTitle(title) {
  const match = title.match(/^([a-z]+): (.+?)(?: \(([A-Z]+-\d+(?:, [A-Z]+-\d+)*)\))?$/);
  if (!match) return [`Title must look like "fix: short summary (AIR-123)"`];
  const errors = [];
  if (!PREFIXES.includes(match[1])) errors.push(`Title prefix must be one of ${PREFIXES.join(', ')}`);
  const subject = match[2].replace(/`[^`]*`/g, '');
  if (subject !== subject.toLowerCase()) errors.push('Title must be lowercase except issue IDs and `code` symbols');
  if (/\.$/.test(match[2])) errors.push('Title must not end with a period');
  if (/\([A-Za-z]+-\d+/.test(match[2])) errors.push('Issue IDs go at the end as "(AIR-123)"');
  return errors;
}

export function checkBranch(branch) {
  const pattern = new RegExp(`^(${PREFIXES.join('|')})/(?:[a-z]+-\\d+-)?[a-z0-9]+(?:-[a-z0-9]+)*$`);
  return pattern.test(branch) ? [] : [`Branch must look like "<${PREFIXES.join('|')}>/air-123-short-slug", all lowercase`];
}

function main(argv) {
  const args = [...argv];
  const take = flag => {
    const index = args.indexOf(flag);
    return index === -1 ? undefined : args.splice(index, 2)[1];
  };
  const title = take('--title');
  const branch = take('--branch');
  if (args.length > 1 || args.some(arg => arg.startsWith('--'))) {
    console.error('Usage: check-pr-body.mjs [body.md] [--title "<title>"] [--branch "<branch>"]');
    return 2;
  }
  const body = readFileSync(args[0] ?? 0, 'utf8');
  const errors = [
    ...checkPrBody(body),
    ...(title === undefined ? [] : checkTitle(title)),
    ...(branch === undefined ? [] : checkBranch(branch)),
  ];
  for (const error of errors) console.error(`✗ ${error}`);
  if (!errors.length) console.log('PR body matches pr-template.md');
  return errors.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
