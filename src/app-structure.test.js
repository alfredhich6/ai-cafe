import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('./App.jsx', import.meta.url), 'utf8');
const styles = await readFile(new URL('./styles.css', import.meta.url), 'utf8');

test('provides skip links to the public and staff main landmarks', () => {
  assert.match(app, /href="#main-content">Skip to content/);
  assert.match(app, /href="#workspace-main">Skip to workspace/);
  assert.match(app, /id="main-content" tabIndex=\{-1\}/);
  assert.match(app, /id="workspace-main" tabIndex=\{-1\}/);
});

test('separates customer and staff landmarks with labelled navigation', () => {
  assert.equal((app.match(/<main\b/g) ?? []).length, 2);
  assert.match(app, /aria-label="Main navigation"/);
  assert.match(app, /aria-label="Staff workspace navigation"/);
});

test('keeps public section headings connected to their landmarks', () => {
  assert.match(app, /id="home" aria-labelledby="hero-title"/);
  assert.match(app, /id="hero-title"/);
  assert.match(app, /id="menu" aria-labelledby="menu-title"/);
  assert.match(app, /id="menu-title"/);
  assert.match(app, /id="about" aria-labelledby="about-title"/);
  assert.match(app, /id="about-title"/);
});

test('provides staff navigation for the café operational areas', () => {
  for (const section of ['overview', 'orders', 'kitchen', 'menu', 'tables', 'team', 'settings']) {
    assert.match(app, new RegExp(`'${section}'`));
  }
  assert.match(app, /aria-current=\{section === id \? 'page' : undefined\}/);
});

test('does not fabricate menu, order, table, or staff records while disconnected', () => {
  assert.match(app, /No sample dishes or prices are shown\./);
  assert.match(app, /No live orders yet/);
  assert.match(app, /No demo data · Nothing has been saved/);
  assert.match(app, /Team directory is unavailable/);
});

test('retains visible keyboard focus and reduced-motion support', () => {
  assert.match(styles, /:focus-visible\s*\{/);
  assert.match(styles, /\.skip-link:focus\s*\{/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('defines narrow-screen layouts for public and staff interfaces', () => {
  assert.match(styles, /body\s*\{[^}]*min-width:\s*320px/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
  assert.match(styles, /@media\s*\(max-width:\s*620px\)/);
  assert.match(styles, /@media\s*\(max-width:\s*380px\)/);
});

test('normalizes invalid staff deep links to the overview route', () => {
  assert.match(app, /const sectionIds = new Set\(sections\.map\(\(\[id\]\) => id\)\)/);
  assert.match(app, /return sectionIds\.has\(requested\) \? requested : 'overview'/);
  assert.match(app, /useState\(sectionFromHash\)/);
  assert.match(app, /setSection\(sectionFromHash\(\)\)/);
});
