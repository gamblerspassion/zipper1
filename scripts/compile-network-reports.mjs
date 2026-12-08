import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Keep the existing lightweight network-name lookup format, but derive it from
// the same reconciled, dated FIN ZIP evidence as the detailed report. A network
// report is not a retail offer, and context-only postal records have no direct evidence.
export function writeNetworkReports(directory) {
  const source = new URL('../public/data/fin-research/', import.meta.url);
  const files = readdirSync(source).filter(f => /^zip-\d{3}\.json$/.test(f)).sort();
  if (!files.length) throw Error('Missing FIN direct ZIP research');
  const seen = new Set();
  for (const file of files) {
    const prefix = file.slice(4, 7);
    const data = JSON.parse(readFileSync(new URL(file, source), 'utf8'));
    const region = new Map();
    for (const [zip, record] of Object.entries(data)) {
      if (!/^\d{5}$/.test(zip) || !zip.startsWith(prefix) || seen.has(zip) || record.basis !== '2020_CENSUS_ZCTA' || !Array.isArray(record.network)) throw Error('Invalid FIN ZIP record: ' + zip);
      seen.add(zip);
      const names = new Set();
      for (const n of record.network) {
        if (n[7] !== '2025-12-31' || !Number.isFinite(n[5]) || !Number.isFinite(n[6]) || n[6] <= 0 || n[5] < 0 || n[5] > n[6] || typeof n[0] !== 'string' || !n[0].trim()) throw Error('Invalid FIN network report: ' + zip);
        if (n[5] > 0) names.add(n[0]);
      }
      region.set(zip, names);
    }
    const names = [...new Set([...region.values()].flatMap(set => [...set]))].sort();
    const indices = new Map(names.map((name, index) => [name, index]));
    const rows = Object.fromEntries([...region].map(([zip, set]) => [zip, [...set].map(name => indices.get(name)).sort((a, b) => a - b)]));
    writeFileSync(join(directory, 'networks-' + prefix + '.json'), JSON.stringify({ names, rows }));
  }
  return files.length;
}
