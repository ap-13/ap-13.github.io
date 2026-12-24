// Opens the page from a copy on the device. It handles that one page and its parts, and nothing else.
//
// Everything in one copy comes from one build. The page is kept only if it carries this build's number,
// and a part only if its contents fit the hash in its name. A new build is stored whole beside the old
// one, and takes over only when nothing is missing.
const BUILD = '084b3ea44c11';
const PARTS = ["objects.45a730b7f995.js","cameras.c21ef2b9b582.js","surveys.74c8a3bdcbf7.js","tonight.85d72c61c779.js","geometric.dfd286979da1.js","prior-dr4.e45c292d1fb0.js","astro.9b06f59c563f.js","check.25239c005592.js"];
const VERSION = `swiss-knife-${BUILD}`;
const PAGE = new URL('./', self.location).href;
const isOurs = (name) => name.startsWith('swiss-knife-');
const addressOf = (file) => new URL(`parts/${file}`, PAGE).href;

/** Keeps the page only if it is this very build, not an older one from a cache or some other reply. */
async function keepPage() {
  const reply = await fetch(new Request(PAGE, { cache: 'reload' }));
  if (!reply.ok || !(await reply.clone().text()).includes(`content="${BUILD}"`)) throw new Error('That was not this version of the page.');
  await (await caches.open(VERSION)).put(PAGE, reply);
}

/** Keeps every part of this build, one after another, each only if it is exactly what its name says. */
async function keepParts() {
  const cache = await caches.open(VERSION);
  for (const file of PARTS) {
    if (await cache.match(addressOf(file))) continue;
    const reply = await fetch(addressOf(file));
    if (!reply.ok) throw new Error(`${file} is not there.`);
    const digest = await crypto.subtle.digest('SHA-256', await reply.clone().arrayBuffer());
    const hash = Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('');
    if (!hash.startsWith(file.split('.').at(-2))) throw new Error(`${file} is not this version of it.`);
    await cache.put(addressOf(file), reply);
  }
}

/** Whether an earlier build kept its parts here. Then this one has to as well, or offline use would shrink. */
async function hadParts() {
  for (const name of (await caches.keys()).filter(isOurs)) {
    if ((await (await caches.open(name)).keys()).some(({ url }) => url.startsWith(addressOf('')))) return true;
  }
  return false;
}

/** Older copies go once no window may still be using them. */
async function tidy(windows) {
  if ((await clients.matchAll({ type: 'window', includeUncontrolled: true })).length > windows) return;
  for (const name of (await caches.keys()).filter(isOurs)) if (name !== VERSION) await caches.delete(name);
}

addEventListener('install', (event) => event.waitUntil((async () => {
  const complete = await hadParts();
  try {
    await keepPage();
    if (complete) await keepParts();
  } catch (error) {
    await caches.delete(VERSION); // nothing half finished stays behind, and the old copy goes on working
    throw error;
  }
  await skipWaiting();
})()));
addEventListener('activate', (event) => event.waitUntil(tidy(0).then(() => clients.claim())));
addEventListener('message', (event) => {
  if (event.data === 'keep everything') event.waitUntil(keepParts().catch(() => {}));
  // The page that just opened is of this build, so if it is the only window, nothing older is in use.
  if (event.data === 'opened') event.waitUntil(tidy(1));
});
addEventListener('fetch', (event) => {
  const address = event.request.url.split(/[?#]/)[0];
  if (event.request.mode === 'navigate' && address === PAGE) {
    event.respondWith(caches.open(VERSION).then((cache) => cache.match(PAGE)).then((copy) => copy ?? fetch(event.request)));
  } else if (address.startsWith(addressOf(''))) {
    // Any copy will do, old or new: the name says exactly which contents it is.
    event.respondWith(caches.match(address).then((copy) => copy ?? fetch(event.request)));
  }
});
