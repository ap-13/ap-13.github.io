/**
 * Turns the saved results of github.com/ap-13/astro-status into the status page.
 * It runs in the browser, and never contacts a service.
 */

interface Last { outcome: string; seconds: number; detail?: string }
interface Place { state: string; checked: string; fresh: boolean; last: Last }
interface Source { kind: string; text?: string; name?: string; url?: string; dated?: string }
interface Check {
  state: string; note?: string; unconfirmed?: boolean; worked?: number; of?: number; disagree?: boolean;
  checked?: string; stale_after?: string; until?: string; source?: Source; locations: Record<string, Place>;
}
interface Official { name: string; url: string; line?: string; state?: string | null; dated?: string; read?: string }
interface Alternative { id?: string; for?: Kind; name?: string; url?: string; limits: string; keep_it_small?: boolean }
interface Service {
  id: string; name: string; mirror_of?: string; need?: string; matches?: string; url?: string; not_checked?: string;
  official?: Official; official_note?: string; earlier?: string; place_note?: string; kindly?: { text: string; name: string; url: string };
  alternatives?: Alternative[]; query?: Check; crossmatch?: Check;
}
export interface Board {
  generated: string; regular_checks_from: string; earlier_label: string; services: Service[];
  big_jobs: { text: string; tool: string };
}
export interface View { now: Date; zone?: string | undefined }

const NEEDS: [string, string, string][] = [
  ['crossmatch', 'cross-match', 'Cross-match'],
  ['catalogues', 'catalogues', 'Catalogues'],
  ['names', 'names', 'Object names'],
  ['images', 'images', 'Images and surveys'],
  ['papers', 'papers', 'Papers'],
];
const PLACES: Record<string, string> = { github: 'GitHub', taiwan: 'a laptop in Taiwan' };

/* ------------------------------------------------------------------ Words */

const esc = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
/** Our own words, with proper apostrophes. Replies from services are quoted as they came. */
const say = (text: string) => esc(text.replace(/'/g, '’'));
const link = (url: string, text: string) =>
  /^(https:\/\/|#)/.test(url) ? `<a href="${esc(url)}">${say(text)}</a>` : say(text);
const list = (items: string[], word: string) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(items.some((i) => i.includes(',')) ? '; ' : ', ')}${items.some((i) => i.includes(',')) ? ';' : ''} ${word} ${items.at(-1)}`;
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
const from = (place: string) => PLACES[place] ?? place;

function parts(date: Date, zone?: string) {
  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: zone }).format(date);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(date);
  return { day, time };
}
/** "today at 13:19 (05:19 UTC)", in the visitor's own time zone. */
function moment(iso: string, { now, zone }: View): string {
  const date = new Date(iso);
  const here = parts(date, zone);
  const utc = parts(date, 'UTC');
  const day = here.day === parts(now, zone).day && Math.abs(+now - +date) < 864e5 ? 'today' : `on ${here.day}`;
  const same = here.day === utc.day && here.time === utc.time;
  const inUTC = here.day === utc.day ? `${utc.time} UTC` : `${utc.day}, ${utc.time} UTC`;
  return `<time datetime="${esc(iso)}">${same ? `${day} at ${here.time} UTC` : `${day} at ${here.time} (${inUTC})`}</time>`;
}
const calendar = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
const took = (seconds: number) =>
  seconds < 1 ? 'in under a second' : `in ${Math.round(seconds)} second${Math.round(seconds) === 1 ? '' : 's'}`;

/* ---------------------------------------------------------------- Verdicts */

type Mark = 'answered' | 'missed' | 'open';
const works = (check?: Check) => check?.state === 'working' && !check.unconfirmed || check?.state === 'slow';
const old = (check: Check, { now }: View) => !!check.stale_after && +now > +new Date(check.stale_after);

/** What one reply amounted to. About our query, or about the service.
    The service's own error text is in the details. */
function reply(last: Last, about: 'query' | 'service'): string {
  switch (last.outcome) {
    case 'ok': return `worked, ${took(last.seconds)}`;
    case 'failed': return 'returned an error';
    case 'wrong_answer': return 'returned something unexpected';
    case 'no_reply': return `gave no answer in ${Math.round(last.seconds)} seconds`;
    case 'unreachable': return about === 'query' ? 'couldn’t reach the service from our checker' : 'couldn’t be reached from our checker';
    default: return about === 'query' ? 'was turned away, because the service is limiting our checker' : 'is limiting our checker';
  }
}

function verdict(check: Check, about: 'query' | 'service' = 'query'): { mark: Mark; text: string } {
  const newest = Object.values(check.locations).sort((a, b) => b.checked.localeCompare(a.checked))[0];
  if (check.source?.kind === 'official' && check.source.name) {
    return { mark: 'missed', text: `is unavailable, according to ${say(check.source.name)}.` };
  }
  if (!newest) return { mark: 'open', text: 'was not tested in the latest run.' };
  const said = reply(newest.last, about);
  switch (check.state) {
    case 'working':
      return check.unconfirmed ? { mark: 'missed', text: `${said}. Earlier checks worked, so it isn’t confirmed.` } : { mark: 'answered', text: `${said}.` };
    case 'slow': return { mark: 'answered', text: `is slow. It ${said}.` };
    case 'intermittent': return { mark: 'answered', text: `is on and off. It worked ${check.worked} of the last ${check.of} times.` };
    case 'queries_fail': return { mark: 'missed', text: `${said}, at least twice in a row.` };
    case 'unreachable': return { mark: 'missed', text: `${said}, at least twice in a row.` };
    case 'unclear': return { mark: 'open', text: newest.last.outcome === 'limited' ? `is unclear. ${say(check.note ?? '')}` : `is unclear. It ${said}. Services often limit GitHub’s computers, so this may not be a fault.` };
    case 'limiting': return { mark: 'open', text: `is unknown. ${say(check.note ?? '')}` };
    case 'planned_downtime': return { mark: 'open', text: 'is in planned downtime.' };
    default:
      return check.unconfirmed ? { mark: 'missed', text: `${said}. One check, not confirmed.` } : { mark: 'open', text: `${said}. The fault may be ours.` };
  }
}

/* -------------------------------------------------------------------- HTML */

// Marks from astronomers' own plots: a measured point, an upper limit, and an open circle.
const DRAWINGS: Record<Mark, string> = {
  answered: '<path d="M10 2.5v15M2.5 10h15M8 2.5h4M8 17.5h4M2.5 8v4M17.5 8v4"/><circle class="solid" cx="10" cy="10" r="3"/>',
  missed: '<path d="M4.5 4h11M10 4v12.5M6.5 13l3.5 3.5 3.5-3.5"/>',
  open: '<circle cx="10" cy="10" r="4.75"/>',
};
const mark = (kind: Mark) => `<svg class="mark" viewBox="0 0 20 20" aria-hidden="true">${DRAWINGS[kind]}</svg>`;
const line = (kind: Mark, html: string, tired = false) => `<li${tired ? ' class="old"' : ''}>${mark(kind)}<span>${html}</span></li>`;

function checkLines(label: string, check: Check, view: View, about: 'query' | 'service' = 'query'): string {
  const tired = old(check, view);
  const places = Object.entries(check.locations);
  if (places.length > 1) {
    return places.map(([place, p]) => line(p.last.outcome === 'ok' ? 'answered' : 'missed',
      `<b>${label}</b> from ${esc(from(place))} ${reply(p.last, about)}, ${moment(p.checked, view)}.`, tired || !p.fresh)).join('');
  }
  const { mark: kind, text } = verdict(check, about);
  return line(kind, `<b>${label}</b> ${text}`, tired);
}

type Kind = 'crossmatch' | 'query';
const LABELS: Record<Kind, string> = { crossmatch: 'cross-match', query: 'simple query' };
const checksOf = (services: Service[]) =>
  services.flatMap((s) => (['crossmatch', 'query'] as const).flatMap((kind) => { const check = s[kind]; return check ? [{ kind, check }] : []; }));

/** "Today at 13:19 (05:19 UTC), from GitHub." once for checks made together. Each check has its own age. */
function whenText(services: Service[], view: View): string {
  const made = checksOf(services).filter(({ check }) => check.checked && Object.keys(check.locations).length === 1);
  const newest = made.map(({ check }) => check).sort((a, b) => (b.checked ?? '').localeCompare(a.checked ?? ''))[0];
  if (!newest?.checked) return '';
  const tired = new Set(made.filter(({ check }) => old(check, view)).map(({ kind }) => kind));
  const fresh = new Set(made.filter(({ check }) => !old(check, view)).map(({ kind }) => kind));
  const age = tired.size === 0 ? ''
    : fresh.size === 0 ? ' That’s too old to rely on.'
    : ` The ${list([...tired].filter((k) => !fresh.has(k)).map((k) => LABELS[k]), 'and') || 'greyed'} result is too old to rely on.`;
  const at = moment(newest.checked, view).replace(/>t(oday)/, '>T$1').replace(/>on /, '>');
  return `${at}, from ${esc(from(Object.keys(newest.locations)[0] ?? ''))}.${age}`;
}

/** An official notice we have read, with its own date and ours. */
function noticeLine(official: Official): string {
  return line('open', say(official.line ?? '').replace('{notice}', link(official.url, official.name)));
}
const noticeDates = (official: Official) =>
  official.dated ? `Dated ${calendar(official.dated)}${official.read ? `, last read by us ${calendar(official.read).replace(official.read.slice(0, 4) === official.dated.slice(0, 4) ? / \d{4}$/ : /$^/, '')}` : ''}.` : '';

/**
 * How an alternative did, judged by the one test that matters here: its cross-match, or a simple
 * query. Rank 0 worked, 1 worked but too long ago, 2 not known, 3 didn't work.
 */
function standing(service: Service, kind: Kind, view: View): { rank: number; text: string } {
  const check = service[kind];
  const what = kind === 'crossmatch' ? 'Cross-match' : 'A simple query';
  if (service.not_checked) return { rank: 2, text: 'Not checked by us.' };
  if (!check?.checked) return { rank: 2, text: `${what} was not tested in the latest run.` };
  const tired = old(check, view);
  if (works(check)) return tired ? { rank: 1, text: `${what} worked, but that result is too old to rely on.` } : { rank: 0, text: `${what} worked at our last check.` };
  if (verdict(check).mark === 'missed') return { rank: 3, text: `${what} didn’t work${tired ? ', but that result is too old to rely on' : ' at our last check'}.` };
  return { rank: 2, text: check.state === 'intermittent' ? `${what} is on and off.` : `${what} was unclear at our last check.` };
}

/** Which test decides: what the option says, or cross-match when both services do it. */
const kindFor = (service: Service, option: Alternative, other: Service): Kind =>
  other.crossmatch && (option.for ? option.for === 'crossmatch' : !!service.matches) ? 'crossmatch' : 'query';

interface Choice { option: Alternative; other: Service | undefined; name: string; rank: number; text: string }

/** Alternatives that worked come first, then alphabetical order. */
function choices(service: Service, options: Alternative[], all: Map<string, Service>, view: View): Choice[] {
  return options.map((option) => {
    const other = option.id ? all.get(option.id) : undefined;
    const how = other ? standing(other, kindFor(service, option, other), view) : { rank: 2, text: '' };
    return { option, other, name: other?.name ?? option.name ?? '', ...how };
  }).sort((a, b) => a.rank - b.rank || byName(a, b));
}

const home = ({ option, other }: Choice) => (other ? `#${other.mirror_of ?? other.id}` : option.url);
function alternativeItem(choice: Choice): string {
  const { option, name, text } = choice;
  const where = home(choice);
  return `<li>${where ? link(where, name) : `<b>${say(name)}</b>`}. ${say(option.limits)} ${option.keep_it_small ? 'Keep jobs small. ' : ''}<span class="context">${text}</span></li>`;
}

/** The error text services sent, word for word, for the details. */
function rawReplies(named: { label: string; check: Check }[]): string {
  const said = new Map<string, Set<string>>();
  for (const { label, check } of named) {
    for (const { last } of Object.values(check.locations)) {
      if (!last.detail || !['failed', 'wrong_answer', 'limited'].includes(last.outcome)) continue;
      said.set(last.detail, (said.get(last.detail) ?? new Set()).add(label));
    }
  }
  if (said.size === 0) return '';
  const rows = [...said].map(([detail, labels]) => { const who = list([...labels], 'and'); return `<p>${esc(who.charAt(0).toUpperCase() + who.slice(1))}: <q>${esc(detail)}</q></p>`; });
  return `<h4>What it replied</h4>${rows.join('')}`;
}

function entry(service: Service, board: Board, view: View): string {
  const all = new Map(board.services.map((s) => [s.id, s]));
  const mirrors = board.services.filter((s) => s.mirror_of === service.id)
    .sort((a, b) => standing(a, 'query', view).rank - standing(b, 'query', view).rank || byName(a, b));
  const { official, crossmatch, query } = service;
  const own = [crossmatch, query].filter((c): c is Check => !!c);
  const options = service.alternatives ?? [];
  const others = choices(service, options.filter((o) => !mirrors.some((m) => m.id === o.id)), all, view);
  const single = (c: Check) => Object.keys(c.locations).length === 1;

  const sameAge = (a: Check, b: Check) => old(a, view) === old(b, view);

  // Two checks that both worked share one line, unless one is out of date. How long each took is in the details.
  const together = crossmatch && query && works(crossmatch) && works(query) && single(crossmatch) && single(query) && sameAge(crossmatch, query);
  const last = (c?: Check) => (c ? Object.values(c.locations)[0]?.last : undefined);
  const alike = !together && crossmatch && query && sameAge(crossmatch, query) && single(crossmatch) && single(query) && !!crossmatch.unconfirmed && !!query.unconfirmed
    && last(crossmatch)?.outcome === last(query)?.outcome;
  const newest = last(query);
  const lines = [
    official?.line && noticeLine(official),
    alike && newest ? line('missed', `<b>Cross-match</b> and a <b>simple query</b> each ${reply(newest, 'query')}. One check each, not confirmed.`, old(query, view)) : '',
    together ? line('answered', '<b>Cross-match</b> and a <b>simple query</b> worked.', old(query, view)) : '',
    !together && !alike && crossmatch && checkLines('Cross-match', crossmatch, view),
    !together && !alike && query && checkLines('Simple query', query, view),
    !official?.line && service.not_checked && line('open', say(service.not_checked)),
  ].filter(Boolean).join('');
  const under = [
    official?.line && noticeDates(official),
    official?.line && service.not_checked && say(service.not_checked),
    whenText([service], view),
    official && !official.line && `Official: ${link(official.url, official.name)}.`,
  ].filter(Boolean).join(' ');

  const mirrorLines = mirrors.map((m) => {
    const place = esc(m.name.replace(/^.*mirror, /, ''));
    if (!m.query) return '';
    if (m.crossmatch && works(m.crossmatch) && works(m.query) && single(m.crossmatch) && single(m.query) && sameAge(m.crossmatch, m.query)) {
      return line('answered', `<b>${place}</b> worked, for cross-match and a simple query.`, old(m.query, view));
    }
    if (!m.crossmatch) return checkLines(place, m.query, view, 'service');
    return checkLines(`${place}, cross-match`, m.crossmatch, view) + checkLines(`${place}, simple query`, m.query, view);
  }).join('');
  const mirrorLimits = mirrors.flatMap((m) => {
    const known = options.find((o) => o.id === m.id);
    return known ? [`<li><b>${esc(m.name.replace(/^.*mirror, /, ''))}.</b> ${say(known.limits)}</li>`] : [];
  }).join('');

  const seconds = (c: Check) => Object.values(c.locations)[0]?.last.seconds ?? 0;
  const replies = rawReplies([
    ...checksOf([service]).map(({ kind, check }) => ({ label: LABELS[kind], check })),
    ...mirrors.flatMap((m) => checksOf([m]).map(({ kind, check }) => ({ label: `${m.name.replace(/^.*mirror, /, '')}, ${LABELS[kind]}`, check }))),
  ]);
  const parts = [
    replies,
    together && `<p>Cross-match worked ${took(seconds(crossmatch))}, and a simple query ${took(seconds(query))}.</p>`,
    mirrorLimits && `<h4>About the mirrors</h4><ul class="options">${mirrorLimits}</ul>`,
    others.length > 0 && `<h4>${mirrors.length ? 'Other alternatives' : 'Alternatives'}</h4><ul class="options">${others.map(alternativeItem).join('')}</ul>`,
    service.kindly && `<h4>How to query it kindly</h4><p>${say(service.kindly.text)} <span class="context">From ${link(service.kindly.url, service.kindly.name)}.</span></p>`,
    service.earlier && `<h4>${say(board.earlier_label)}</h4><p>${say(service.earlier)}</p>`,
    service.official_note && `<p>${say(service.official_note)}</p>`,
  ].filter((p): p is string => !!p);
  // With only alternatives inside, the summary already says what they are.
  const alone = parts.length === 1 && others.length > 0;
  const more = alone ? (parts[0] ?? '').replace(/^<h4>.*?<\/h4>/, '') : parts.join('');
  const summary = alone ? (mirrors.length ? 'Other alternatives' : 'Alternatives') : 'Details and alternatives';
  // X-Match is what most people come for, so its alternatives are open. Other services that
  // failed name the ones that worked, and everything else is folded.
  const open = official?.state === 'unavailable';
  const failed = own.some((c) => c.checked && verdict(c).mark === 'missed');
  const good = others.filter((o) => o.rank === 0).map((o) => link(home(o) ?? '', o.name));
  const instead = failed && !open && good.length ? `<p class="under instead">Alternatives that worked at our last check: ${list(good, 'and')}.</p>` : '';

  return `<article class="entry columns" id="${esc(service.id)}">
    <h3>${service.url && service.not_checked ? link(service.url, service.name) : esc(service.name)}</h3>
    <div class="body">
      <ul class="log">${lines}</ul>
      ${under ? `<p class="under">${under}</p>` : ''}
      ${service.place_note ? `<p class="under">${say(service.place_note)}</p>` : ''}
      ${mirrors.length ? `<h4>Mirrors, run by others. Keep jobs small.</h4><ul class="log">${mirrorLines}</ul><p class="under">${whenText(mirrors, view)}</p>` : ''}
      ${instead}
      ${more ? `<details data-key="${esc(service.id)}"${open ? ' open' : ''}><summary>${summary}</summary>${more}</details>` : ''}
    </div>
  </article>`;
}

/** Every cross-match test, by the catalogue it matches against. */
function ledger(board: Board, view: View): string {
  const tested = board.services.filter((s) => s.crossmatch && s.matches);
  const catalogues = [...new Set(tested.map((s) => s.matches ?? ''))].sort((a, b) => Number(b.startsWith('Gaia')) - Number(a.startsWith('Gaia')) || a.localeCompare(b));
  return catalogues.map((catalogue) => {
    const rows = tested.filter((s) => s.matches === catalogue).sort(byName).map((s) => {
      const check = s.crossmatch as Check;
      const { mark: kind, text } = verdict(check, 'service');
      return line(kind, `${link(`#${s.mirror_of ?? s.id}`, s.name)} ${text}`, old(check, view));
    }).join('');
    return `<div class="against columns"><h3>Against ${esc(catalogue)}</h3><div class="body"><ul class="log">${rows}</ul></div></div>`;
  }).join('');
}

export function answer(board: Board, view: View): { sentence: string; when: string } {
  const working = board.services.filter((s) => s.crossmatch && s.matches && works(s.crossmatch)).sort(byName);
  const fresh = working.filter((s) => s.crossmatch && !old(s.crossmatch, view));
  const describe = (services: Service[]) => {
    const main = services.filter((s) => !s.mirror_of);
    const use = main.length ? main : services;
    const catalogues = [...new Set(use.map((s) => s.matches ?? ''))].sort((a, b) => Number(b.startsWith('Gaia')) - Number(a.startsWith('Gaia')));
    return catalogues.map((c) => `with ${esc(c)}, using ${esc(list(use.filter((s) => s.matches === c).map((s) => s.name), 'or'))}`).join(', or ');
  };
  const times = working.map((s) => s.crossmatch?.checked ?? '').sort();
  const places = [...new Set(working.flatMap((s) => Object.keys(s.crossmatch?.locations ?? {})))].map(from);
  const last = times.at(-1);
  if (fresh.length) return { sentence: `Yes, ${describe(fresh)}.`, when: last ? `Checked ${moment(last, view)}, from ${esc(list(places, 'and'))}.` : '' };
  if (working.length && last) return { sentence: 'We can’t say right now. Our last check is too old.', when: `It worked ${moment(last, view)}, ${describe(working)}.` };
  return { sentence: 'Not with any service we could check.', when: 'Matching on your own computer still works. See the alternatives below.' };
}

export function render(board: Board, view: View): string {
  const { sentence, when } = answer(board, view);
  const xmatch = board.services.find((s) => s.id === 'xmatch');
  const early = +view.now < +new Date(`${board.regular_checks_from}T00:00:00Z`);
  const groups = NEEDS.map(([need, id, title]) => {
    const services = board.services.filter((s) => s.need === need).sort(byName);
    const head = need === 'crossmatch'
      ? `<p class="lede">Each test uploads one position and passes only if the right source comes back.</p>${ledger(board, view)}` : '';
    const tail = need === 'crossmatch'
      ? `<div class="columns big"><h3>For a big job</h3><p class="body">${say(board.big_jobs.text)} ${link(board.big_jobs.tool, 'TOPCAT')} can do the matching.</p></div>` : '';
    return `<section class="need" id="${id}"><h2>${title}</h2>${head}${services.map((s) => entry(s, board, view)).join('')}${tail}</section>`;
  }).join('');

  return `<div class="answer">
      <p class="sentence">${sentence}</p>
      <p class="when">${when}</p>
      ${xmatch?.official?.state === 'unavailable' && xmatch.official.dated ? `<p>CDS X-Match itself is listed as unavailable in ${link(xmatch.official.url, xmatch.official.name)} of ${calendar(xmatch.official.dated)}.</p>` : ''}
      ${early ? `<p>These results come from a single first run. Regular checks start on ${calendar(board.regular_checks_from)}.</p>` : ''}
    </div>
    <nav class="jump" aria-label="On this page"><ul>${NEEDS.map(([, id, title]) => `<li><a href="#${id}">${title}</a></li>`).join('')}</ul></nav>
    <p class="key-to-marks"><span>${mark('answered')} worked</span> <span>${mark('missed')} didn’t work</span> <span>${mark('open')} not checked, or unclear</span></p>
    ${groups}`;
}
