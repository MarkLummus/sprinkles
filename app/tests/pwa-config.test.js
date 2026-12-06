// 15-01: the plugin's options, the precache list, the manifest colours and the five pins, read as text.
// Node environment. A change to any of these moves what the worker keeps, when it updates, or what the
// installed app looks like, so each is held here and not trusted to a comment.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
// Whole-line comments are dropped, so a comment that names an option cannot satisfy or fail a check.
const config = read('../vite.config.js')
  .split('\n')
  .filter((line) => !/^\s*\/\//.test(line))
  .join('\n');
const pkg = JSON.parse(read('../package.json'));
const tokens = read('../src/styles/tokens.css');

describe('the plugin options in vite.config.js', () => {
  it.each([
    "strategies: 'injectManifest'",
    "srcDir: 'sw'",
    "filename: 'sw.js'",
    "registerType: 'prompt'",
    'injectRegister: false',
    'useCredentials: true',
    "globPatterns: ['index.html', 'assets/**/*.{js,css}', 'fonts/**/*.woff2']",
  ])('holds %s', (option) => {
    expect(config).toContain(option);
  });

  it('holds neither autoUpdate nor devOptions', () => {
    expect(config).not.toContain('autoUpdate');
    expect(config).not.toContain('devOptions');
  });
});

describe('the manifest colours', () => {
  const background = tokens.match(/--app-background:\s*([^;]+);/)?.[1].trim();

  it('reads --app-background from tokens.css', () => {
    expect(background).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it.each(['theme_color', 'background_color'])('%s equals --app-background', (key) => {
    const value = config.match(new RegExp(`${key}:\\s*'([^']+)'`))?.[1];
    expect(value?.toLowerCase()).toBe(background.toLowerCase());
  });
});

describe('the five pins', () => {
  it.each([
    ['dependencies', 'workbox-window'],
    ['devDependencies', 'vite-plugin-pwa'],
    ['devDependencies', 'workbox-build'],
    ['devDependencies', 'workbox-precaching'],
    ['devDependencies', 'workbox-routing'],
  ])('%s holds %s at an exact version', (section, name) => {
    const version = pkg[section][name];
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('pins vite-plugin-pwa 2.0.0 and the workbox packages 7.4.1', () => {
    expect(pkg.devDependencies['vite-plugin-pwa']).toBe('2.0.0');
    expect(pkg.dependencies['workbox-window']).toBe('7.4.1');
    for (const name of ['workbox-build', 'workbox-precaching', 'workbox-routing']) {
      expect(pkg.devDependencies[name]).toBe('7.4.1');
    }
  });
});
