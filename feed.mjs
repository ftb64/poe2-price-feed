// Adds the Path of Exile 2 Currency Exchange hours that prices.json is missing. Run: node feed.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LEAGUE = 'Conquerors of Wraeclast';
const FILE = new URL('prices.json', import.meta.url);
const HOUR = 3600;
const KEEP = 72; // hours kept in the file
const AT_ONCE = 6; // each digest is about 3 MB

export const ITEMS = {
  exalted: 'CurrencyAddModToRare', chaos: 'CurrencyRerollRare', divine: 'CurrencyModValues',
  pjo: 'CurrencyAddSkillGemSocket5', annul: 'CurrencyRemoveMod', vaal: 'CurrencyCorrupt',
  chance: 'CurrencyUpgradeRandomly', alch: 'CurrencyUpgradeToRare', gcp: 'CurrencyGemQuality',
  regal: 'CurrencyUpgradeMagicToRare', scrap: 'CurrencyArmourQuality', whet: 'CurrencyWeaponQuality',
};
// The page reads the numbers by position, so this order must not change.
export const PAIRS = [['chaos', 'divine'], ['chaos', 'exalted'], ['divine', 'exalted'],
  ...['pjo', 'annul', 'vaal', 'chance', 'alch', 'gcp', 'regal', 'scrap', 'whet']
    .flatMap((k) => [[k, 'chaos'], [k, 'divine'], [k, 'exalted']])];
const id = (k) => 'Metadata/Items/Currency/' + ITEMS[k];

// [hour, then for each pair: volume of the first, volume of the second]; null while GGG has not released the hour
async function fetchHour(h) {
  const res = await fetch('https://web.poecdn.com/api/currency-exchange/poe2/' + h,
    { headers: { 'User-Agent': 'poe2-price-feed (GitHub Actions)' }, signal: AbortSignal.timeout(60_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return toRow(h, await res.json());
}

export function toRow(h, digest) {
  const row = [h, ...Array(2 * PAIRS.length).fill(0)];
  for (const m of digest.markets) {
    if (m.league !== LEAGUE) continue;
    const i = PAIRS.findIndex(([a, b]) => m.market_pair.includes(id(a)) && m.market_pair.includes(id(b)));
    if (i < 0) continue;
    row[1 + 2 * i] = Number(m.volume_traded[id(PAIRS[i][0])]) || 0;
    row[2 + 2 * i] = Number(m.volume_traded[id(PAIRS[i][1])]) || 0;
  }
  return row;
}

// Returns the new rows (newest first), or null when nothing was added. One failed hour never loses the others.
export async function refresh(rows, now, get = fetchHour) {
  const have = new Map(rows.map((r) => [r[0], r]));
  const newest = Math.floor(now / 1000 / HOUR) * HOUR - HOUR; // GGG only publishes finished hours
  const missing = Array.from({ length: KEEP }, (_, i) => newest - i * HOUR).filter((h) => !have.has(h));
  let added = 0;
  for (let i = 0; i < missing.length; i += AT_ONCE) {
    const batch = missing.slice(i, i + AT_ONCE);
    (await Promise.allSettled(batch.map(get))).forEach((r, j) => {
      if (r.status === 'rejected') console.warn('skipped', new Date(batch[j] * 1000).toISOString(), String(r.reason));
      else if (r.value) { have.set(batch[j], r.value); added++; }
    });
  }
  return added ? [...have.values()].sort((a, b) => b[0] - a[0]).slice(0, KEEP) : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).rows : [];
  const rows = await refresh(old, Date.now());
  if (rows) {
    const pairs = PAIRS.map((p) => p.join('|'));
    fs.writeFileSync(FILE, `{"league":${JSON.stringify(LEAGUE)},"pairs":${JSON.stringify(pairs)},"rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
  }
  console.log(rows ? `newest hour ${new Date(rows[0][0] * 1000).toISOString()}, ${rows.length} hours` : 'nothing new');
}
