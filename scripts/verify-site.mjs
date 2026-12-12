import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

// Verify the deployment contract independently of the site's configured baseURL.
const origin = 'https://yangjiexin.com';
const directory = resolve('dist');
const files = new Set(readdirSync(directory, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => '/' + relative(directory, join(entry.parentPath, entry.name))));
const pages = new Map();
const links = [];

for (const path of ['/index.html', '/blog/index.html', '/categories/index.html', '/projects/index.html',
  '/resources/index.html', '/about/index.html', '/search/index.html', '/ai-course/index.html', '/rss.xml']) {
  assert(files.has(path), 'Missing site route: ' + path);
}
for (const name of ['portfolio', '_astro', 'pagefind', 'sitemap-index.xml', 'sitemap.xml']) {
  assert(!existsSync(join(directory, name)), 'Unexpected output: ' + name);
}

const read = path => readFileSync(join(directory, path), 'utf8');
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&#43;', '+').replaceAll('&#39;', "'");
for (const path of files) {
  const bytes = readFileSync(join(directory, path));
  const text = (bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes).toString('utf8');
  assert(!/-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|"TunnelSecret"/.test(text), 'Credential marker in ' + path);
  if (path.endsWith('.css')) {
    for (const [, src] of text.matchAll(/url\(["']?([^"')\s]+)["']?\)/g)) {
      if (!src.startsWith('data:') && !src.startsWith('#')) links.push([path, src]);
    }
  }
  if (!path.endsWith('.html')) continue;

  const route = path.replace(/index\.html$/, '');
  const html = text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, tag => tag.slice(0, tag.indexOf('>') + 1));
  const canonical = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
  assert(canonical, 'Missing canonical: ' + path);
  assert.equal(decodeURI(decode(canonical)), origin + route, 'Wrong canonical: ' + path);
  assert(/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html), 'Missing noindex: ' + path);
  assert(!html.includes('#ZgotmplZ'), 'Invalid template URL or CSS in ' + path);
  for (const [, url] of html.matchAll(/<meta\b[^>]*property="og:(?:url|image)"[^>]*content="([^"]+)"/g)) {
    assert.equal(new URL(url).origin, origin, 'Wrong social metadata origin: ' + path);
    links.push([route, url]);
  }
  pages.set(route, new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), match => decode(match[1]))));
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) links.push([route, url]);
  for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const entry of set.split(',')) links.push([route, entry.trim().split(/\s+/)[0]]);
  }
}

for (const [source, href] of links) {
  const url = new URL(decode(href), origin + source);
  if (url.origin !== origin) continue;
  const target = decodeURIComponent(url.pathname);
  assert(!target.split('/').includes('..'), 'Path escapes site: ' + href);
  const route = target.endsWith('/index.html') ? target.slice(0, -10) : target;
  const ids = pages.get(route);
  assert(ids || files.has(target), 'Broken local link: ' + source + ' → ' + href);
  if (ids && url.hash) {
    assert(ids.has(decodeURIComponent(url.hash.slice(1))), 'Broken anchor: ' + source + ' → ' + href);
  }
}

const posts = [...pages.keys()].filter(url => /^\/blog\/[^/]+\/$/.test(url)).sort();
assert(posts.length > 0, 'No blog posts');
const feed = [];
for (const [, raw] of read('/rss.xml').matchAll(/<link>([^<]+)<\/link>/g)) {
  const url = new URL(decode(raw));
  assert.equal(url.origin, origin);
  const route = decodeURIComponent(url.pathname);
  assert(pages.has(route), 'Broken RSS link: ' + raw);
  if (route !== '/') feed.push(route);
}
assert.deepEqual(feed.sort(), posts, 'RSS must contain each published article exactly once');

const indexes = [...files].filter(name => /^\/offline-search-index\.zh\.[\da-f]+\.json$/.test(name));
assert.equal(indexes.length, 1, 'Expected one Chinese OINK search index');
const index = JSON.parse(read(indexes[0]));
const indexed = index.map(row => decodeURIComponent(row.ref));
for (const ref of indexed) assert(pages.has(ref), 'Broken search result: ' + ref);
for (const route of [...posts, '/ai-course/', '/projects/', '/resources/', '/about/']) {
  assert(indexed.includes(route), 'Not searchable: ' + route);
}
assert(read('/index.html').includes(indexes[0]), 'Homepage does not use the built search index');
assert(!/^Disallow:\s*\/\s*$/m.test(read('/robots.txt')), 'Crawlers cannot see noindex');
console.log(pages.size + ' HTML pages, ' + feed.length + ' RSS posts and ' + index.length + ' search records verified.');
