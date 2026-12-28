import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('./App.jsx', import.meta.url), 'utf8');
const styles = await readFile(new URL('./styles.css', import.meta.url), 'utf8');

test('provides a skip link that targets the focusable main landmark', () => {
  assert.match(app, /<a className="skip-link" href="#main-content">Skip to content<\/a>/);
  assert.match(app, /<main id="main-content" tabIndex=\{-1\}>/);
});

test('exposes one main landmark and a labelled primary navigation', () => {
  assert.equal((app.match(/<main\b/g) ?? []).length, 1);
  assert.match(app, /<nav className="main-nav" aria-label="Main navigation">/);
});

test('keeps section headings connected to their section landmarks', () => {
  assert.match(app, /<section className="hero" id="home" aria-labelledby="hero-title">/);
  assert.match(app, /<h1 id="hero-title">/);
  assert.match(app, /<section className="menu-section" id="menu" aria-labelledby="menu-title">/);
  assert.match(app, /<h2 id="menu-title">/);
  assert.match(app, /<section className="about-section" id="about" aria-labelledby="about-title">/);
  assert.match(app, /id="about-title"/);
});

test('keeps the menu honest until a verified API contract is available', () => {
  assert.match(app, /The live menu will appear here as soon as the café API is configured and connected\./);
  assert.match(app, /No sample dishes or prices are shown\./);
});

test('retains visible keyboard focus and reduced-motion support', () => {
  assert.match(styles, /:focus-visible\s*\{/);
  assert.match(styles, /\.skip-link:focus\s*\{/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('defines narrow-screen layouts down to the supported 320px viewport', () => {
  assert.match(styles, /body\s*\{[^}]*min-width:\s*320px/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
  assert.match(styles, /@media\s*\(max-width:\s*420px\)/);
});
