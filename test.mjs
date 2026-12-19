// node test.mjs
import assert from 'node:assert/strict';
import { refresh, toRow, PAIRS, ITEMS, LEAGUE } from './feed.mjs';

const H = 1797631200, now = (H + 3600 + 400) * 1000, width = 1 + 2 * PAIRS.length;
const id = (k) => 'Metadata/Items/Currency/' + ITEMS[k];
const market = (league, a, b, va, vb) => ({ league, market_pair: [id(b), id(a)], volume_traded: { [id(a)]: va, [id(b)]: vb } });
const row = toRow(H, { markets: [market('Standard', 'chaos', 'divine', 1, 1), market(LEAGUE, 'chaos', 'divine', 3277138, 167515), market(LEAGUE, 'whet', 'exalted', 7, 9)] });
assert.equal(row.length, width);
assert.deepEqual(row.slice(0, 5), [H, 3277138, 167515, 0, 0]);
assert.deepEqual(row.slice(-2), [7, 9]);

const asked = [];
const get = async (h) => { asked.push(h); if (h > H) return null; if (h === H - 7200) throw new Error('down'); return [h]; };
let rows = await refresh([], now, get);
assert.equal(asked.length, 72); assert.equal(rows.length, 71); assert.equal(rows[0][0], H);
asked.length = 0; rows = await refresh(rows, now, async (h) => [h]);
assert.equal(rows.length, 72); assert.equal(rows[2][0], H - 7200);
assert.equal(await refresh(rows, now, get), null); assert.equal(asked.length, 0);
assert.equal(await refresh(rows, now + 3600e3, get), null); assert.deepEqual(asked, [H + 3600]);
rows = await refresh(rows, now + 3600e3, async (h) => [h]);
assert.equal(rows.length, 72); assert.equal(rows[0][0], H + 3600);
console.log('ok');
