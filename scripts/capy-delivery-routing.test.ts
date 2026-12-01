import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const root = process.env.CAPY_SKILLS_ROOT || new URL('../estack-capy/skills/', import.meta.url);
const read = (file: string) => readFileSync(new URL(file, typeof root === 'string' ? `file://${root.replace(/\/$/, '')}/` : root), 'utf8');
const estack = read('estack/SKILL.md');
const mode = read('poteto-mode/SKILL.md');
const delivery = read('poteto-mode/playbooks/delivery.md');

test('explicit delivery routing preserves standalone use and bounded stages', () => {
  expect(estack).toContain('Plan approval alone is not a build kickoff');
  expect(estack).toContain('Keep standalone Estack tasks on their normal playbook');
  expect(mode).toContain('Delivery before those broad program triggers');
  expect(mode).toContain('This rule takes precedence over full-playbook todo lists');
  expect(mode).toContain('Do not restart the feature');
  expect(mode).toContain('Reviewers stay code-read-only');
});

test('approval sources and cross-Captain reports do not widen authorization', () => {
  expect(delivery).toContain('Do not prototype or build from "approved" alone');
  expect(delivery).toContain('Do not make the user relay it');
  expect(delivery).toContain("user's exact words, thread or comment reference, timestamp, approved artifact revision, and limits");
  expect(delivery).toContain('neither transfers its crew nor makes its reports automatically reach the next stage');
  expect(delivery).toContain('Require an explicit `message_agent` handoff');
  expect(delivery).toContain('The delivery issue is a Capy issue');
  expect(delivery).toContain('When a Linear spec exists, link it from the delivery issue');
  expect(delivery).toContain('A Linear spec is never an alternative delivery record');
});

test('failures recheck affected gates with bounded root-cause escalation', () => {
  expect(delivery).toContain('Allow at most two fix attempts for the same failure');
  expect(delivery).toContain('principle-attack-the-premise');
  expect(delivery).toContain('Re-run the failed gate and every affected downstream gate on the new head');
  expect(delivery).toContain('A material change reopens only the affected scope or design decision');
  expect(delivery).toContain('Do not reset the retry count');
});

test('status and readiness require current proof, not dispatch or summaries', () => {
  expect(delivery).toContain('"Dispatched" is not "passed"');
  expect(delivery).toContain('Do not claim tests ran from reports alone');
  expect(delivery).toContain('Never present old-head proof as current-head proof');
  expect(delivery).toContain('Never merge or enable auto-merge');
  expect(delivery).toContain("explicit approval for each named PR");
  expect(delivery).toContain('Do not claim a real end-to-end pilot from a synthetic handoff exercise');
});

test('reusable delivery skills contain no personal Captain roster', () => {
  for (const text of [estack, mode, delivery]) expect(text).not.toMatch(/AIR-(?:304|302|303|17|8|20)\b/);
});

test('PR review precedes independent engineering review and final QA video', () => {
  const stages = delivery.slice(delivery.indexOf('#### Run the stages in order'), delivery.indexOf('#### Own CI'));
  for (const stage of ['open the PR before design review', 'image-only `ui-review`', 'independent engineering reviewer', 'independent acceptance specialist']) {
    expect(stages.indexOf(stage)).toBeGreaterThanOrEqual(0);
  }
  expect(stages.indexOf('open the PR before design review')).toBeLessThan(stages.indexOf('image-only `ui-review`'));
  expect(stages.indexOf('image-only `ui-review`')).toBeLessThan(stages.indexOf('independent engineering reviewer'));
  expect(stages.indexOf('independent engineering reviewer')).toBeLessThan(stages.indexOf('independent acceptance specialist'));
  expect(stages).toContain('use `capture` for the final PR video evidence');
  expect(stages).toContain('Later UI fixes require affected acceptance journeys and video evidence again');
  for (const file of ['poteto-mode/playbooks/feature.md', 'poteto-mode/playbooks/opening-a-pr.md']) {
    expect(read(file)).toMatch(/opens? the PR before/);
  }
});

test('only the acceptance specialist watches CI and scoped specialists bypass Babysit', () => {
  expect(delivery).toContain('Only the acceptance specialist monitors CI');
  expect(delivery).toContain('`capy.subscribe`');
  expect(delivery).toContain('source: { type: "pull"');
  expect(delivery).toContain('Confirm fully green CI on the final head');
  expect(mode).toContain('specialists do not poll, wait on, or babysit CI');
  expect(read('poteto-mode/playbooks/babysit.md')).toContain('A bounded specialist stage never starts Babysit');
  expect(read('estack/references/personal-defaults.md')).toContain("acceptance specialist's final merge package");
});

test('public review images and QA video are accepted without changing media ownership', () => {
  for (const file of ['ui-review/SKILL.md', 'ui-review/references/publishing.md']) {
    const text = read(file);
    expect(text).toContain('tools.pr.uploadAsset');
    expect(text).toContain('image-only');
    expect(text).toContain('secrets or credentials');
  }
  expect(read('ui-review/references/publishing.md')).toContain('Drive link is allowed, not required');
  expect(delivery).toContain('"this is totally fine"');
});

test('stages hand off directly through the delivery issue with no coordinator', () => {
  expect(delivery).toContain('No coordinator routes work');
  expect(delivery).toContain('Every handoff names the delivery issue, moves the issue to the new stage, and comments on the issue what was handed off');
  expect(delivery).toContain('Chief of Staff is a read-only status view and never routes work');
  expect(delivery).toContain('A status view reads the issue and never routes work');
  const scoped = mode.slice(mode.indexOf('## Scoped stages'), mode.indexOf('## Writing the reply'));
  expect(scoped).toContain('hand off directly to the next stage');
  expect(scoped).toContain('move it to the new stage');
  expect(estack).toContain('Hand off directly to the next stage when your gate passes');
  expect(delivery.replace('No coordinator routes work', '')).not.toContain('coordinator');
  expect(scoped).not.toContain('coordinator');
  for (const file of ['estack/SKILL.md', 'estack/references/personal-defaults.md', 'poteto-mode/playbooks/opening-a-pr.md', 'poteto-mode/playbooks/feature.md', 'poteto-mode/playbooks/babysit.md', 'prove-it-ships/SKILL.md']) {
    expect(read(file)).not.toMatch(/coordinator|\bCEO\b/);
  }
  const readme = read('../README.md');
  expect(readme).not.toMatch(/\bCEO\b/);
  expect(readme).toContain('Chief of Staff | Read-only status');
});

test('the planner holds kickoff and answers scope questions mid-run', () => {
  expect(delivery).toContain("The user's explicit go for the named scope");
  expect(delivery).toContain('the planner answers product and scope questions from every stage');
  expect(delivery).toContain('Escalate to the user only when the spec does not cover the question');
  expect(delivery).toContain('goes to the planner as a question instead');
  expect(mode).toContain('Ask the planner product and scope questions');
  expect(read('prove-it-ships/SKILL.md')).toContain('ask PM instead');
  expect(read('prove-it-ships/SKILL.md')).toContain('Post status on the delivery issue');
});

test('parallel features stay separate and share exclusive resources one at a time', () => {
  expect(delivery).toContain('Each feature has one delivery issue');
  expect(delivery).toContain('each with its own delivery issue, branch, and crew threads');
  expect(delivery).toContain('Never mix feedback, findings, approvals, or evidence between features');
  expect(delivery).toContain('run them on it one at a time');
  expect(delivery).toContain("resolves merge conflicts with the PR's base on the feature branch and re-tests");
});

test('the acceptance specialist merges only on the user okay for that PR', () => {
  for (const text of [delivery, mode]) {
    expect(text).toContain('the acceptance specialist runs the final PR merge into its base only after the user explicitly okays that PR');
    expect(text).toContain('It never merges a PR on its own');
    expect(text).not.toContain('Only the user merges');
  }
});

test('after the PR handoff the engineering reviewer fixes its own findings and the acceptance specialist owns the rest', () => {
  const stages = delivery.slice(delivery.indexOf('#### Run the stages in order'), delivery.indexOf('#### Run features in parallel'));
  expect(stages).not.toMatch(/(?:findings?|fix(?:es)?)[^.]*\bto the builder\b/);
  expect(delivery).toContain('the engineering reviewer owns fixes for its own accepted findings, and the acceptance specialist owns every other fix that is not UI-only');
  expect(delivery).toContain('runs one crew thread or subagent that reviews and a separate one that fixes');
  expect(delivery).toContain("The fix side fixes the accepted findings and pushes directly to the PR's feature branch");
  expect(delivery).toContain('The review side re-reads the fix diff before the handoff');
  expect(delivery).toContain('hands off to the acceptance specialist with the head SHA');
  expect(delivery).toContain('Record every other finding on the issue and hand it forward with the build');
  for (const text of [delivery, mode]) {
    expect(text).toContain('It never pushes to the base, never force-pushes, and never merges');
    expect(text).not.toContain('reviewer stays read-only');
  }
  expect(mode).toContain('the engineering reviewer fixes its own accepted findings, and the acceptance specialist owns every other fix');
  const readme = read('../README.md');
  expect(readme).toContain('fix crew fixes accepted findings');
  expect(readme).not.toContain('Staff Eng stays read-only');
  expect(readme).not.toContain("including Staff Eng's findings");
  expect(delivery).not.toMatch(/\bwith main\b|\bto main\b/);
});

test('after design approval the reviewer and acceptance specialist keep the approved UI and route visible changes to the designer', () => {
  for (const text of [delivery, mode]) {
    expect(text).toContain('may change anything behind the UI, such as logic, data, performance, and refactors, but never what the user sees or the user flow');
    expect(text).toContain('layout, spacing, copy, colours, motion, loading, empty or error states, or the order of steps');
    expect(text).toContain('Send it back to the designer, which makes the change and runs a `ui-review` covering only the affected screens');
    expect(text).not.toMatch(/screenshot (?:diff|comparison) (?:step|check|gate)|compare screenshots against the approved round/i);
  }
  expect(delivery).toContain('the designer for UI-only fixes during visual review and any visible change after design approval');
});
