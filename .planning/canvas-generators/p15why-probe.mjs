// Sid, 2026-12-07 (R3_UpdateWhy's notes): does closing tab 2 (Next version typed) let tab 1's Edit draft be written, and does Cancel in tab 2? WebKit, 1366, coarse.
//   node p15why-probe.mjs <dist>   -> prints afterClose, reopenNotice, afterCancel
import { webkit } from '/Users/mark/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core/index.mjs';
import { startServers } from '/Users/mark/Documents/projects/sprinkles/.planning/milestones/v1-phases/03.5-separate-the-recipe-from-the-sheet/03.5-probe-harness.mjs';
const drafts = (page) => page.evaluate(() => new Promise((res) => { const o = indexedDB.open('sprinkles'); o.onsuccess = () => { const r = o.result.transaction('drafts').objectStore('drafts').getAll(); r.onsuccess = () => res(r.result.map((d) => ({ kind: d.kind, p: JSON.stringify(d.payload) }))); }; }));
const { appUrl, close } = await startServers({ appRoot: process.argv[2] }); const browser = await webkit.launch();
const out = {};
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true }); const a = await ctx.newPage(); a.setDefaultTimeout(15000);
  await a.goto(appUrl + '/notebook'); await a.waitForSelector('.shell');
  await a.getByRole('button', { name: 'New recipe', exact: true }).click(); await a.getByLabel('Name', { exact: true }).fill('Probe'); await a.getByRole('button', { name: 'Start', exact: true }).click(); await a.waitForURL('**/notebook/new');
  await a.getByRole('button', { name: 'Add ingredient', exact: true }).click(); await a.locator('button', { hasText: /^Heavy cream, 36% fat/ }).first().click(); await a.getByLabel(/grams/).first().fill('500');
  await a.getByRole('button', { name: 'Save', exact: true }).click(); await a.waitForFunction(() => !location.pathname.endsWith('/notebook/new'));
  const vp = new URL(a.url()).pathname; await a.getByRole('button', { name: 'Edit', exact: true }).click(); await a.waitForURL('**/edit'); await a.waitForTimeout(600);
  const b = await ctx.newPage(); await b.goto(appUrl + vp); await b.waitForSelector('.shell'); await b.getByRole('button', { name: 'Next version', exact: true }).click();
  await b.getByLabel('Why', { exact: true }).first().click(); await b.keyboard.type('Why words'); await b.waitForTimeout(700);
  await b.close();
  await a.bringToFront(); await a.getByLabel('Recipe description', { exact: true }).first().click(); await a.keyboard.type('Alpha'); await a.waitForTimeout(700);
  out.afterClose = (await drafts(a)).map((d) => ({ kind: d.kind, alpha: d.p.includes('Alpha'), why: d.p.includes('Why words') }));
  const c = await ctx.newPage(); await c.goto(appUrl + vp); await c.waitForSelector('.shell'); await c.waitForTimeout(1200);
  out.reopenNotice = await c.evaluate(() => (document.querySelector('.page-status') || {}).textContent);
  const cancel = c.getByRole('button', { name: 'Cancel', exact: true }); out.cancelCount = await cancel.count();
  if (out.cancelCount) { await cancel.first().click(); await c.waitForTimeout(700); }
  await a.bringToFront(); await a.getByLabel('Recipe description', { exact: true }).first().click(); await a.keyboard.type(' Beta'); await a.waitForTimeout(700);
  out.afterCancel = (await drafts(a)).map((d) => ({ kind: d.kind, alphaBeta: d.p.includes('Alpha Beta'), why: d.p.includes('Why words') }));
} finally { await browser.close(); await close(); console.log(JSON.stringify(out, null, 1)); }
