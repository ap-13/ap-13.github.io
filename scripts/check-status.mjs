// Checks the status page's rendering with made-up results. Contacts nothing.
//   node scripts/check-status.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { render, answer } from '../src/lib/status.ts';

const saved = JSON.parse(readFileSync(new URL('status-sample.json', import.meta.url), 'utf8'));
const soon = new Date('2026-12-24T05:30:00Z');
const board = (change = () => {}) => { const b = structuredClone(saved); change(Object.fromEntries(b.services.map((s) => [s.id, s]))); return b; };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const entry = (b, id, view = { now: soon, zone: 'Asia/Taipei' }) => { const html = render(b, view); const i = html.indexOf(`id="${id}"`); return text(html.slice(i, html.indexOf('</article>', i))); };

assert.equal(answer(board(), { now: soon }).sentence, 'Yes, with Gaia DR3, using GAVO or MAST.');
assert.match(answer(board(), { now: new Date('2026-12-26T00:00:00Z') }).sentence, /can’t say/);
const fail = (s) => { s.crossmatch.state = 'queries_fail'; s.crossmatch.unconfirmed = false; };
assert.equal(answer(board((s) => fail(s.gavo)), { now: soon }).sentence, 'Yes, with Gaia DR3, using MAST.');
assert.equal(answer(board((s) => { fail(s.gavo); fail(s.mast); }), { now: soon }).sentence, 'Yes, with SIMBAD, using SIMBAD mirror, IDIA (South Africa).');
assert.match(answer(board((s) => { fail(s.gavo); fail(s.mast); fail(s['simbad-idia']); }), { now: soon }).sentence, /^Not with any/);

// Two places that disagree are both shown, with where and when.
const two = board((s) => { s.sdss.query.locations.taiwan = { state: 'unreachable', checked: '2026-12-24T05:26:00Z', fresh: true, last: { outcome: 'unreachable', seconds: 20 } }; });
assert.match(entry(two, 'sdss'), /from GitHub worked.*from a laptop in Taiwan couldn’t reach the service/);

// Times are the visitor's own, with UTC, and dates appear when they differ.
assert.match(entry(board(), 'gavo'), /[Tt]oday at 13:19 \(05:19 UTC\)/);
assert.match(entry(board(), 'gavo', { now: soon, zone: 'America/Los_Angeles' }), /Today at 21:19 \(24 December, 05:19 UTC\)/);
assert.match(entry(board(), 'gavo', { now: soon, zone: 'UTC' }), /Today at 05:19 UTC/);

// Text from a service can't become markup.
const nasty = board((s) => { s['gaia-aip'].query.locations.github.last.detail = '<img src=x onerror=alert(1)>"'; });
assert.ok(!render(nasty, { now: soon }).includes('<img')); 

// 1. The headline and the alternatives agree: a cross-match is judged by the age of the cross-match
// test only. At 12:00 UTC the simple queries of 05:19 are out of date and the cross-matches aren't.
const options = (html, id) => {
  const at = html.indexOf(`id="${id}"`);
  const list = html.slice(at, html.indexOf('</article>', at)).split('<ul class="options">').at(-1).split('</ul>')[0];
  return list.split('<li>').slice(1).map(text).map((t) => t.trim());
};
const crossmatchers = ['xmatch', 'tapvizier', 'gaia-esa', 'gaia-aip', 'gaia-ari'];
const noon = { now: new Date('2026-12-24T12:00:00Z'), zone: 'Asia/Taipei' };
const night = { now: new Date('2026-12-24T20:00:00Z'), zone: 'Asia/Taipei' };
assert.equal(answer(board(), noon).sentence, 'Yes, with Gaia DR3, using GAVO or MAST.');
assert.match(answer(board(), night).sentence, /can’t say/);
for (const id of crossmatchers) {
  for (const name of ['GAVO', 'MAST']) {
    const at = (view) => options(render(board(), view), id).find((o) => o.startsWith(name)) ?? '';
    assert.match(at(noon), /Cross-match worked at our last check\./, `${id}, ${name} at noon`);
    assert.doesNotMatch(at(noon), /too old/, `${id}, ${name} at noon`);
    assert.match(at(night), /Cross-match worked, but that result is too old to rely on\./, `${id}, ${name} at night`);
  }
}
// GAVO's own entry keeps the two ages apart as well.
assert.match(entry(board(), 'gavo', noon), /Cross-match worked, in 2 seconds\..*The simple query result is too old to rely on\./);
assert.doesNotMatch(entry(board(), 'gavo', noon), /That’s too old/);
// Where only a simple query matters, only the simple query counts.
assert.match(options(render(board(), noon), 'datalab').find((o) => o.startsWith('GAVO')), /A simple query worked, but that result is too old/);

// 2. A test that wasn't run isn't called untried: ESA Gaia's details list four tries from Taiwan.
for (const view of [{ now: soon }, noon, night]) {
  assert.match(entry(board(), 'gaia-esa', view), /Cross-match was not tested in the latest run\./);
  assert.match(entry(board(), 'gaia-esa', view), /none of our 4 cross-matches worked/);
  assert.doesNotMatch(text(render(board(), view)), /tested yet|haven’t tested/);
}

// 3. Alternatives that worked come first, even once every result is old.
for (const view of [{ now: soon }, noon, night]) {
  const names = options(render(board(), view), 'gaia-esa').map((o) => o.split(' .')[0]);
  assert.deepEqual(names, ['GAVO', 'MAST', 'TOPCAT or Aladin Desktop, on your own computer', 'Gaia@AIP']);
}

// What must be on the page.
const whole = text(render(board(), { now: soon, zone: 'Asia/Taipei' }));
for (const s of saved.services.filter((x) => !x.mirror_of)) assert.ok(whole.includes(s.name), s.name);
assert.match(whole, /Dated 7 December 2026, last read by us 24 December\./);
assert.match(entry(board(), 'cadc'), /Not checked by us/);
assert.doesNotMatch(whole, /\d\s?%|\bslower\b|\bfaster\b|\bbest\b/i);
// One morning's counts are folded away, labelled, and SDSS says why it may be.
const html = render(board(), { now: soon, zone: 'Asia/Taipei' });
const folded = html.match(/<details[\s\S]*?<\/details>/g).join('');
const outside = text(html.replace(/<details[\s\S]*?<\/details>/g, ''));
assert.match(text(folded), /One morning’s tests, 24 December From Taiwan, it answered 4 of our 21 requests/);
assert.doesNotMatch(outside, /of our \d+|none of our/);
assert.match(outside, /That may be the connection from there/);
// Raw error text is in the details only.
assert.doesNotMatch(outside, /HTTP \d|ORA-|UsageFault/);
assert.match(outside, /Cross-match and a simple query each returned an error ?\. One check each, not confirmed/);
assert.match(text(folded), /Cross-match and simple query: HTTP 503: no available server/);
assert.match(text(folded), /Cross-match: Caltech.*ORA-12537: TNS:connection closed/);
for (const id of ['gavo', 'mast', 'arxiv', 'sdss', 'gaia-esa', 'gaia-aip', 'irsa']) assert.match(html, new RegExp(`data-key="${id}"><summary>`), `${id} is folded`);

// The built site has no copy of the results, at /astro-status/ or anywhere else.
const dist = new URL('../dist/', import.meta.url);
if (existsSync(dist)) {
  assert.ok(!existsSync(new URL('astro-status/', dist)), 'dist/astro-status/ exists');
  for (const f of readdirSync(dist, { recursive: true }).filter((f) => /\.(html|js|json)$/.test(f))) assert.ok(!readFileSync(new URL(f, dist), 'utf8').includes('stale_after":'), `${f} holds results`);
  for (const f of readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html') && f !== 'status/index.html')) assert.ok(!/href="[^"]*\/status\/"/.test(readFileSync(new URL(f, dist), 'utf8')), `${f} links to the page`);
}
console.log('The status page renders as it should.');
