// Opens the page from a copy on the device. It handles that one page and nothing else.
// A new build has a new version below, which replaces the old copy.
const BUILD = '706bdbeb7866';
const VERSION = `swiss-knife-${BUILD}`;
const PAGE = new URL('./', self.location).href;

/** Keeps the page only if it is this very build, not an older one from a cache or some other reply. */
async function keep() {
  const reply = await fetch(new Request(PAGE, { cache: 'reload' }));
  if (!reply.ok || !(await reply.clone().text()).includes(`content="${BUILD}"`)) throw new Error('That was not this version of the page.');
  await (await caches.open(VERSION)).put(PAGE, reply);
  await skipWaiting();
}
addEventListener('install', (event) => event.waitUntil(keep()));
addEventListener('activate', (event) => {
  const old = (name) => name.startsWith('swiss-knife-') && name !== VERSION;
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter(old).map((name) => caches.delete(name)))).then(() => clients.claim()));
});
addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate' || event.request.url.split(/[?#]/)[0] !== PAGE) return;
  event.respondWith(caches.open(VERSION).then((cache) => cache.match(PAGE)).then((copy) => copy ?? fetch(event.request)));
});
