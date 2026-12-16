// Component tests for the static website (jsdom is set in package.json).
// Each test loads a page into jsdom and checks its structure and that
// every local asset and link really exists on disk.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const load = (file) => {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  document.documentElement.innerHTML = html;
};

// true for relative URLs; false for http(s), mailto, #anchors, data: ...
const isLocal = (u) => u && !/^(https?:|mailto:|tel:|#|data:|\/\/)/i.test(u);

const exists = (u) => {
  const clean = u.split('#')[0].split('?')[0];
  return fs.existsSync(path.join(ROOT, clean));
};

const attr = (selector, name) =>
  [...document.querySelectorAll(selector)].map((e) => e.getAttribute(name));

describe('index.html', () => {
  beforeAll(() => load('index.html'));

  test('has a non-empty <title>', () => {
    expect(document.title.trim().length).toBeGreaterThan(0);
  });

  test('has a main <h1> heading', () => {
    expect(document.querySelectorAll('h1').length).toBeGreaterThanOrEqual(1);
  });

  test('every local image exists', () => {
    const missing = attr('img[src]', 'src').filter(isLocal)
      .filter((s) => !exists(s));
    expect(missing).toEqual([]);
  });

  test('every local stylesheet and script exists', () => {
    const refs = [...attr('link[href]', 'href'), ...attr('script[src]', 'src')]
      .filter(isLocal);
    expect(refs.filter((r) => !exists(r))).toEqual([]);
  });

  test('every local navigation link points to an existing page', () => {
    const broken = attr('a[href]', 'href').filter(isLocal)
      .filter((h) => !exists(h));
    expect(broken).toEqual([]);
  });
});
