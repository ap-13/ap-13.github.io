// Checks the built site in dist/ without any dependencies.
//   npm run check:dist
// Use the same SITE_URL and BASE_PATH as the build. Pass a folder to check
// somewhere other than dist/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const origin = new URL(process.env.SITE_URL || 'https://atharvapatil.xyz').origin;
const base = `/${(process.env.BASE_PATH || '/').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

const walk = (dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((file) => join(dir, file))
    .filter((file) => statSync(file).isFile());

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`No build found in ${dist}/. Run "npm run build" first.`);
  process.exit(1);
}

const files = walk(dist);
const pages = files.filter((file) => file.endsWith('.html'));
const html = new Map(pages.map((file) => [file, readFileSync(file, 'utf8')]));
const decode = (text) => text.replaceAll('&amp;', '&').replaceAll('&#38;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const attrs = (text, name) => [...text.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => decode(m[1]));

/** The file a URL path would be served from, or null. */
function resolve(pathname) {
  if (!pathname.startsWith(base)) return null;
  const path = join(dist, decodeURIComponent(pathname.slice(base.length)));
  if (pathname.endsWith('/')) return existsSync(join(path, 'index.html')) ? join(path, 'index.html') : null;
  return existsSync(path) && statSync(path).isFile() ? path : null;
}

// Links, assets and anchors.
let links = 0;
for (const [file, text] of html) {
  const page = relative(dist, file);
  const pageUrl = new URL(base + page.replace(/index\.html$/, ''), origin);
  const targets = [...attrs(text, 'href'), ...attrs(text, 'src'), ...attrs(text, 'srcset').flatMap((s) => s.split(',').map((x) => x.trim().split(/\s+/)[0]))];
  for (const target of targets) {
    if (/^(mailto|data):/.test(target)) continue;
    const url = new URL(target, pageUrl);
    if (url.origin !== origin) continue;
    links += 1;
    const found = resolve(url.pathname);
    if (!found) fail(page, `broken link to ${target}`);
    else if (url.hash && !attrs(html.get(found) ?? '', 'id').includes(decodeURIComponent(url.hash.slice(1)))) fail(page, `missing anchor ${target}`);
  }
  for (const [tag] of text.matchAll(/<(?:script|img|iframe|source|link)\b[^>]*>/g)) {
    if (/rel="canonical"/.test(tag)) continue;
    const source = attrs(tag, 'src')[0] ?? (tag.startsWith('<link') ? attrs(tag, 'href')[0] : undefined);
    if (source && new URL(source, pageUrl).origin !== origin) fail(page, `loads a third-party resource: ${source}`);
  }
}

// Assets referred to from CSS.
for (const file of files.filter((f) => /\.(css|html)$/.test(f))) {
  for (const [, raw] of readFileSync(file, 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (raw.startsWith('data:')) continue;
    const at = new URL(base + relative(dist, file), origin);
    if (!resolve(new URL(raw, at).pathname)) fail(relative(dist, file), `missing CSS asset ${raw}`);
  }
}

// Pages kept out of search and the sitemap on purpose. Remove status/ and toolkit/ when Tools links to them.
const unlisted = ['404.html', 'status/index.html', 'toolkit/index.html'];

// Page metadata.
const seen = { title: new Map(), description: new Map() };
for (const [file, text] of html) {
  const page = relative(dist, file);
  const title = /<title>([^<]+)<\/title>/.exec(text)?.[1];
  const description = /<meta name="description" content="([^"]+)"/.exec(text)?.[1];
  for (const [kind, value] of Object.entries({ title, description })) {
    if (!value) fail(page, `no ${kind}`);
    else if (seen[kind].has(value)) fail(page, `same ${kind} as ${seen[kind].get(value)}`);
    else seen[kind].set(value, page);
  }
  if ((text.match(/<h1\b/g) ?? []).length !== 1) fail(page, 'should have exactly one h1');
  if (unlisted.includes(page)) {
    if (!text.includes('<meta name="robots" content="noindex"')) fail(page, 'should be noindex');
    continue;
  }
  const expected = new URL(base + page.replace(/index\.html$/, ''), origin).href;
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(text)?.[1];
  if (canonical !== expected) fail(page, `canonical is ${canonical}, expected ${expected}`);
}

// The sitemap lists every other page once, and nothing else.
const sitemap = files.filter((f) => /sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('');
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
const expected = pages.map((f) => relative(dist, f)).filter((p) => !unlisted.includes(p)).map((p) => new URL(base + p.replace(/index\.html$/, ''), origin).href).sort();
if (JSON.stringify(listed) !== JSON.stringify(expected)) fail('sitemap', `lists ${listed.length} pages, expected ${expected.length}`);

// Drafts and private files must leave no trace.
const textFiles = files.filter((f) => /\.(html|xml|css|js|json|txt|svg|webmanifest)$/.test(f));
const everything = textFiles.map((f) => readFileSync(f, 'utf8')).join('\n').replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
const names = files.map((f) => relative(dist, f)).join('\n');
const notebook = 'src/content/notebook';
let drafts = 0;
for (const file of existsSync(notebook) ? walk(notebook).filter((f) => f.endsWith('.md')) : []) {
  const [, frontmatter = '', body = ''] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(readFileSync(file, 'utf8')) ?? [];
  if (/^draft:\s*false\s*$/m.test(frontmatter)) continue;
  drafts += 1;
  const field = (name) => new RegExp(`^${name}:\\s*(.+)$`, 'm').exec(frontmatter)?.[1]?.replace(/^(['"])(.*)\1$/, '$2');
  const slug = basename(file, extname(file));
  const lines = body.split('\n').map((line) => line.replace(/[#*_`>[\]]/g, '').trim()).filter((line) => line.length > 24);
  for (const needle of [field('title'), field('description'), ...lines]) {
    if (needle && everything.includes(needle)) fail(file, `draft text found in the build: "${needle.slice(0, 60)}"`);
  }
  if (names.includes(slug) || everything.includes(`/${slug}`)) fail(file, 'draft path found in the build');
  for (const [, image] of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
    const stem = basename(image, extname(image));
    if (!/^https?:/.test(image) && existsSync(join(dirname(file), image)) && names.includes(stem)) fail(file, `draft image found in the build: ${image}`);
  }
}
if (/\.md$|HANDOFF|Opus/im.test(names)) fail('dist', 'contains a private or source file');
if (/https?:\/\/(localhost|\d{1,3}(\.\d{1,3}){3})/.test(everything)) fail('dist', 'contains a localhost or IP address');

if (problems.length > 0) {
  console.error(`${problems.length} problem(s) in ${dist}/\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`${dist}/ is fine: ${pages.length} pages, ${links} internal links and assets, ${drafts} draft(s) kept out.`);
