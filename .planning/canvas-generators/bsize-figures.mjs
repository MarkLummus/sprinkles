// Sid, 2026-12-21: the figures the batch size boards (bsize.py) print, computed with the app's own domain modules (read only), never typed.
//   node bsize-figures.mjs   -> bsize-figures.json
// For the seed's Coconut, version 2: the rows scaled by one ingredient (Coconut Milk to 400 g, Mark's full can) and to a total of 1,500 g, each exact and rounded by
// the rule the boards propose (whole grams; under 10 g, to 0.1 g), with computeBalance for the version as written, the exact scale and the rounded scale.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { coconutV2 } from '../../app/src/data/coconut.js';
import { computeBalance } from '../../app/src/domain/composition.js';
import { rowGrams } from '../../app/src/domain/rows.js';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const round = (g) => (g < 10 ? Math.round(g * 10) / 10 : Math.round(g));
const rows = coconutV2.rows.filter((r) => !r.removed);
const mass = rows.reduce((t, r) => t + rowGrams(r), 0);
const withGrams = (r, g) => ({ ...r, portions: [{ ...r.portions[0], grams: g }] });
const r3 = (v) => Math.round(v * 1000) / 1000;
const pick = (b) => ({ mass: r3(b.mass), pac: r3(b.pac), pod: r3(b.pod), ...Object.fromEntries(Object.entries(b.percent).map(([k, v]) => [k, r3(v)])) });
function scaled(factor) {
  const list = rows.map((r) => { const now = rowGrams(r); const exact = now * factor; const rounded = round(exact); return { name: r.ingredientName, now, exact: Math.round(exact * 1000) / 1000, rounded, changed: Math.abs(exact - rounded) > 1e-9 }; });
  const total = list.reduce((t, r) => t + r.rounded, 0);
  return { factor, rows: list, exactTotal: Math.round(mass * factor * 1000) / 1000, roundedTotal: Math.round(total * 10) / 10,
    balanceExact: pick(computeBalance(rows.map((r) => withGrams(r, rowGrams(r) * factor)))), balanceRounded: pick(computeBalance(rows.map((r, i) => withGrams(r, list[i].rounded)))) };
}
const can = rows.find((r) => /Coconut Milk/.test(r.ingredientName));
const out = { version: coconutV2.id, mass, balance: pick(computeBalance(rows)), equipment: coconutV2.equipment, overrun: coconutV2.iceEd.overrunPercent,
  byIngredient: { name: can.ingredientName, now: rowGrams(can), to: 400, ...scaled(400 / rowGrams(can)) }, byTotal: { to: 1500, ...scaled(1500 / mass) } };
// 2026-12-21, for BS_Record (decide-bsize-batch-from-scaled-print): how often what the Sheet prints gives back every amount it printed. For each whole total from half the mix to three times it, the
// print is scaled to that total and rounded; then the batch is scaled from the printed Total (one decimal), or from the printed factor (two decimals), and the rounded amounts are compared.
const grams = rows.map(rowGrams); const amounts = (f) => grams.map((g) => round(g * f)); const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const back = { totals: 0, fromPrintedTotal: 0, fromPrintedFactor: 0, worstFromTotalG: 0, worstFromFactorG: 0 }; const gap = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
for (let t = Math.ceil(mass / 2); t <= mass * 3; t += 1) { const p = amounts(t / mass); const T = Math.round(p.reduce((x, y) => x + y, 0) * 10) / 10; const a = amounts(T / mass); const b = amounts(Math.round((t / mass) * 100) / 100);
  back.totals += 1; if (same(p, a)) back.fromPrintedTotal += 1; if (same(p, b)) back.fromPrintedFactor += 1; back.worstFromTotalG = Math.max(back.worstFromTotalG, r3(gap(p, a))); back.worstFromFactorG = Math.max(back.worstFromFactorG, r3(gap(p, b))); }
// 2026-12-22, for BS_Print and BS_Record (decide-bsize-record-factor-source): a print scaled to a whole gram amount of the can's ingredient (that row printed as asked, the rest rounded), then the
// batch scaled from the number printed in each other row. The Sheet does not say which row was asked for.
const c0 = rows.indexOf(can); const byRow = (i, g) => grams.map((x, k) => (k === i ? g : round(x * g / grams[i]))); const o = { tries: 0, same: 0, worstG: 0 };
for (let t = Math.ceil(grams[c0] / 2); t <= grams[c0] * 3; t += 1) { const p = byRow(c0, t); p.forEach((g, i) => { if (i === c0) return; const q = byRow(i, g); o.tries += 1; if (same(p, q)) o.same += 1; o.worstG = Math.max(o.worstG, r3(gap(p, q))); }); }
back.otherRow = o;
out.readBack = back;
await writeFile(path.join(HERE, 'bsize-figures.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ mass, balance: out.balance, ing: [out.byIngredient.factor, out.byIngredient.roundedTotal], tot: [out.byTotal.factor, out.byTotal.roundedTotal, out.byTotal.rows.map((r) => [r.name, r.exact, r.rounded])], bR: out.byTotal.balanceRounded }, null, 0));
