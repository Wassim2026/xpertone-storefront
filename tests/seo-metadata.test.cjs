const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const origin = 'https://www.xpertonecreative.com';

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

function locations(file) {
  return Array.from(read(file).matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
}

function sourcePath(url) {
  assert.ok(url.startsWith(origin + '/'), url);
  const pathname = url.slice(origin.length + 1);
  return pathname === '' || pathname.endsWith('/') ? pathname + 'index.html' : pathname;
}

test('submitted URLs have page files and do not redirect', () => {
  const submitted = locations('sitemap.xml').flatMap(url => locations(sourcePath(url)));
  assert.ok(submitted.length > 0);
  assert.equal(new Set(submitted).size, submitted.length, 'duplicate sitemap URLs');

  const { redirects } = JSON.parse(read('vercel.json'));
  const redirectSources = new Set(redirects.filter(rule => !rule.has && !rule.missing).map(rule => rule.source));
  for (const url of submitted) {
    assert.ok(fs.existsSync(path.join(root, sourcePath(url))), url);
    assert.ok(!redirectSources.has(url.slice(origin.length)), url);
  }
});

test('submitted landing pages and guides use complete metadata and their own canonical', () => {
  const submitted = ['sitemap-pages.xml', 'sitemap-categories.xml', 'sitemap-blog.xml'].flatMap(locations);
  const clipped = /(?:\u2026|&hellip;|&#8230;|\.\.\.)\s*$/i;
  for (const url of submitted) {
    const html = read(sourcePath(url));
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
    const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1];
    const canonicals = Array.from(html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi), match => match[1]);
    assert.ok(title && !clipped.test(title), 'missing or clipped title: ' + url);
    assert.ok(description && !clipped.test(description), 'missing or clipped description: ' + url);
    assert.deepEqual(canonicals, [url], 'canonical: ' + url);
    assert.doesNotMatch(html, /<meta\s+name="(?:robots|googlebot)"\s+content="[^"]*\bnoindex\b/i, url);
  }
});
