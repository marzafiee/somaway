// Release helper, run by .github/workflows/release.yml.
//
// For each version in CHANGELOG.md:
// - The version in package.json gets a draft release with its notes, ready
//   for the APK. Publishing the draft creates the tag.
// - Older versions get a tag only (no release), placed on main just before
//   the first pull request of the next version.
// - Pull requests named in the notes (#3, or #1 to #11) go into a milestone
//   with the same name, like v1.1.0.
// It's safe to run again: anything that already exists is left alone.
// With DRY_RUN=1 it only writes the plan to the job summary.

import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY;
const HEAD = process.env.GITHUB_SHA;
const DRY = process.env.DRY_RUN === '1';
const out = [];
const say = (s = '') => { console.log(s); out.push(s); };
const fail = (msg) => { console.log(`::error::${msg}`); finish(); process.exit(1); };
const finish = () => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n'); };
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const gh = (...args) => run('gh', args);
const list = (path, jq) => gh('api', '--paginate', path, '-q', jq).split('\n').filter(Boolean).map((l) => l.split('\t'));
const cmp = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/** Pull request numbers named in the notes. "#1 to #11" counts every number in between. */
function prsIn(text) {
  const n = new Set();
  for (const [, a, b] of text.matchAll(/#(\d+) to #(\d+)/g)) for (let i = +a; i <= +b; i++) n.add(i);
  for (const [, a] of text.matchAll(/(?<![\w&/])#(\d+)\b/g)) n.add(+a);
  return [...n].sort((a, b) => a - b);
}

// 1. One entry per "## [1.1.0] - 2026-12-10" heading. [Unreleased] is skipped.
const entries = [];
let cur = null;
for (const line of readFileSync('CHANGELOG.md', 'utf8').replace(/\r\n/g, '\n').split('\n')) {
  if (line.startsWith('## ')) {
    const m = line.match(/^## \[(\d+\.\d+\.\d+)\](?: - (\d{4}-\d{2}-\d{2}))?/);
    cur = m ? { version: m[1], tag: `v${m[1]}`, date: m[2] || '', lines: [] } : null;
    if (cur) entries.push(cur);
  } else if (cur && !/^\[[^\]]+\]: \S+/.test(line)) cur.lines.push(line);
}
for (const e of entries) {
  e.notes = e.lines.join('\n').trim();
  e.prs = prsIn(e.notes);
}
entries.sort((a, b) => cmp(a.version, b.version));

// 2. The app's version has to match in both files and have changelog notes
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const appVersion = JSON.parse(readFileSync('app.json', 'utf8')).expo?.version;
say(`## Release plan for SomaWay ${version}${DRY ? ' (preview, nothing changes)' : ''}`);
say();
if (appVersion !== version) fail(`app.json says ${appVersion} but package.json says ${version}. Make them match.`);
if (!entries.some((e) => e.version === version)) fail(`CHANGELOG.md has no "## [${version}] - YYYY-MM-DD" section yet.`);

// 3. What GitHub has already
const releases = new Map(list(`repos/${REPO}/releases?per_page=100`, '.[] | [.tag_name, (if .draft then "a draft" else "published" end)] | @tsv'));
const tags = new Set(list(`repos/${REPO}/tags?per_page=100`, '.[] | [.name] | @tsv').map(([t]) => t));
const milestones = new Map(list(`repos/${REPO}/milestones?state=all&per_page=100`, '.[] | [.title, (.number | tostring)] | @tsv'));
const tmp = mkdtempSync(join(tmpdir(), 'notes-'));

function release(e, prev, next) {
  const c = cmp(e.version, version);
  if (c > 0) return say(`- **Release:** skipped, package.json is still on ${version}.`);
  if (c < 0) return tag(e, next);
  if (releases.has(e.tag)) return say(`- **Release:** already ${releases.get(e.tag)}, left as it is.`);
  const args = ['--title', `SomaWay ${e.version}`, '--draft'];
  let on = `the existing ${e.tag} tag`;
  if (!tags.has(e.tag)) { args.push('--target', HEAD); on = `${HEAD.slice(0, 7)} (the tag is made when you publish)`; }
  let body = e.notes;
  body += '\n\n### Install on Android\n\nDownload `somaway.apk` below and open it on an Android phone. If it asks, allow installs from your browser.';
  if (prev) body += `\n\n**Full changelog:** https://github.com/${REPO}/compare/${prev.tag}...${e.tag}`;
  const file = join(tmp, `${e.tag}.md`);
  writeFileSync(file, body + '\n');
  say(`- **Release:** ${DRY ? 'would draft' : 'drafted'} a release on ${on}. Nothing is published.`);
  if (!DRY) gh('release', 'create', e.tag, '--notes-file', file, ...args);
  ['', '<details><summary>Release notes</summary>', '', body, '', '</details>', ''].forEach((l) => say(l));
}

/** An older version gets its tag on main, just before the next version's first pull request. */
function tag(e, next) {
  if (tags.has(e.tag)) return say(`- **Tag:** ${e.tag} is already there, left as it is.`);
  const pr = next?.prs[0];
  if (!pr) return say(`- **Tag:** skipped, ${next ? next.tag : 'no newer version'} names no pull request to place it before.`);
  const [merged, sha] = gh('api', `repos/${REPO}/pulls/${pr}`, '-q', '[(.merged | tostring), .merge_commit_sha] | @tsv').split('\t');
  if (merged !== 'true') return say(`- **Tag:** skipped, #${pr} isn't merged yet.`);
  const target = run('git', ['rev-parse', `${sha}^1`]);
  say(`- **Tag:** ${DRY ? 'would add' : 'added'} ${e.tag} on ${target.slice(0, 7)}, just before #${pr}.`);
  if (!DRY) gh('api', `repos/${REPO}/git/refs`, '-f', `ref=refs/tags/${e.tag}`, '-f', `sha=${target}`, '--silent');
}

function milestone(e) {
  if (!e.prs.length) return say('- **Milestone:** none, the notes name no pull requests.');
  let num = milestones.get(e.tag);
  if (!num) {
    const desc = e.notes.split('\n\n')[0].replace(/\n/g, ' ').slice(0, 250);
    say(`- **Milestone:** ${DRY ? 'would create' : 'created'} ${e.tag}.`);
    if (!DRY) {
      num = gh('api', `repos/${REPO}/milestones`, '-f', `title=${e.tag}`, '-f', `description=${desc}`, '-q', '.number | tostring');
      milestones.set(e.tag, num);
    }
  }
  const added = [];
  for (const n of e.prs) {
    let has;
    try {
      has = gh('api', `repos/${REPO}/issues/${n}`, '-q', '.milestone.title // ""');
    } catch {
      say(`  - #${n} wasn't found, skipped.`);
      continue;
    }
    if (has === e.tag) continue;
    if (has) { say(`  - #${n} is already in ${has}, left there.`); continue; }
    added.push(`#${n}`);
    if (!DRY) gh('api', '-X', 'PATCH', `repos/${REPO}/issues/${n}`, '-F', `milestone=${num}`, '--silent');
  }
  say(`- **Milestone ${e.tag}:** ${added.length ? `${DRY ? 'would add' : 'added'} ${added.join(', ')}` : 'nothing new to add'}.`);
}

entries.forEach((e, i) => {
  say(`### ${e.tag}${e.date ? ` (${e.date})` : ''}`);
  release(e, entries[i - 1], entries[i + 1]);
  milestone(e);
  say();
});
finish();
