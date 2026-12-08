// Gera database/seed.sql a partir dos mesmos dados de demonstração usados pelo fallback JSON.
import { writeFileSync } from 'fs';
import { join } from 'path';
import { APP_NAME } from '../packages/shared/src/constants';
import { buildSeed } from '../packages/shared/src/seed';

const NOW = Date.now();
const q = (v: string | undefined) => (v === undefined ? 'NULL' : `'${v.replace(/'/g, "''")}'`);
const ago = (iso: string | undefined) => (iso === undefined ? 'NULL' : `now() - interval '${((NOW - new Date(iso).getTime()) / 3_600_000).toFixed(2)} hours'`);

const seed = buildSeed(NOW);
const out: string[] = [`-- ${APP_NAME} — dados de demonstração (20 ocorrências). Gerado por database/generate-seed.ts`, 'BEGIN;'];
for (const o of seed) {
  out.push(
    `INSERT INTO occurrences (protocol, category, risk, status, description, neighborhood, geom, photo_url, resolution_photo_url, reporter_name, assignee, confirmations, created_at, updated_at, resolved_at) VALUES (${q(o.protocol)}, ${q(o.category)}, ${q(o.risk)}, ${q(o.status)}, ${q(o.description)}, ${q(o.neighborhood)}, ST_SetSRID(ST_MakePoint(${o.lng}, ${o.lat}), 4326)::geography, ${q(o.photoUrl)}, ${q(o.resolutionPhotoUrl)}, ${q(o.reporterName)}, ${q(o.assignee)}, ${o.confirmations}, ${ago(o.createdAt)}, ${ago(o.updatedAt)}, ${ago(o.resolvedAt)}) ON CONFLICT DO NOTHING;`
  );
  for (const h of o.history) {
    out.push(`INSERT INTO occurrence_history (protocol, status, at, note, by) VALUES (${q(o.protocol)}, ${q(h.status)}, ${ago(h.at)}, ${q(h.note)}, ${q(h.by)});`);
  }
}
out.push(`SELECT setval('protocol_seq', ${seed.length});`, 'COMMIT;', '');
writeFileSync(join(__dirname, 'seed.sql'), out.join('\n'));
console.log(`seed.sql gerado com ${seed.length} ocorrências.`);
