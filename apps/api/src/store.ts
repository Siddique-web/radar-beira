import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { buildSeed, createOccurrence, type NewOccurrenceInput, type Occurrence } from '@beira/shared';

export interface Store {
  readonly kind: 'postgres' | 'memory';
  all(): Promise<Occurrence[]>;
  get(protocol: string): Promise<Occurrence | undefined>;
  create(input: NewOccurrenceInput, photoUrl?: string): Promise<Occurrence>;
  save(o: Occurrence): Promise<void>;
}

/** Fallback local: memória com persistência em ficheiro JSON (corre sem PostgreSQL). */
export class MemoryStore implements Store {
  readonly kind = 'memory' as const;
  private items: Occurrence[];
  constructor(private file: string) {
    let loaded: Occurrence[] | undefined;
    try { loaded = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* primeira execução */ }
    this.items = loaded?.length ? loaded : buildSeed(Date.now());
    this.persist();
  }
  private persist() {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(this.items, null, 2));
    } catch (e) { console.warn('Não foi possível gravar o JSON local:', (e as Error).message); }
  }
  async all() { return structuredClone(this.items); }
  async get(protocol: string) { const o = this.items.find((x) => x.protocol === protocol); return o ? structuredClone(o) : undefined; }
  async create(input: NewOccurrenceInput, photoUrl?: string) {
    const seq = this.items.reduce((m, o) => Math.max(m, parseInt(o.protocol.split('-')[2], 10)), 0) + 1;
    const o = createOccurrence(input, seq, photoUrl);
    this.items.push(o); this.persist();
    return structuredClone(o);
  }
  async save(o: Occurrence) {
    const i = this.items.findIndex((x) => x.protocol === o.protocol);
    if (i >= 0) this.items[i] = structuredClone(o); else this.items.push(structuredClone(o));
    this.persist();
  }
}

/** PostgreSQL + PostGIS (esquema em database/schema.sql). */
export class PgStore implements Store {
  readonly kind = 'postgres' as const;
  constructor(private pool: Pool) {}

  static async connect(url: string) {
    const pool = new Pool({ connectionString: url, max: 10 });
    await pool.query('select postgis_version()');
    return new PgStore(pool);
  }

  private map(r: any, history: any[]): Occurrence {
    return {
      protocol: r.protocol, category: r.category, risk: r.risk, status: r.status, lat: Number(r.lat), lng: Number(r.lng),
      neighborhood: r.neighborhood, description: r.description, photoUrl: r.photo_url ?? undefined,
      resolutionPhotoUrl: r.resolution_photo_url ?? undefined, reporterName: r.reporter_name ?? undefined,
      assignee: r.assignee ?? undefined, confirmations: r.confirmations, createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(), resolvedAt: r.resolved_at ? new Date(r.resolved_at).toISOString() : undefined,
      history: history.map((h) => ({ status: h.status, at: new Date(h.at).toISOString(), note: h.note ?? undefined, by: h.by ?? undefined }))
    };
  }
  private async load(where = '', params: unknown[] = []) {
    const { rows } = await this.pool.query(
      `select o.*, ST_Y(geom::geometry) as lat, ST_X(geom::geometry) as lng from occurrences o ${where} order by created_at`, params);
    if (!rows.length) return [];
    const h = await this.pool.query('select * from occurrence_history where protocol = any($1) order by at, id', [rows.map((r) => r.protocol)]);
    return rows.map((r) => this.map(r, h.rows.filter((x) => x.protocol === r.protocol)));
  }
  all() { return this.load(); }
  async get(protocol: string) { return (await this.load('where protocol = $1', [protocol]))[0]; }
  async create(input: NewOccurrenceInput, photoUrl?: string) {
    const { rows } = await this.pool.query("select nextval('protocol_seq') as n");
    const o = createOccurrence(input, Number(rows[0].n), photoUrl);
    await this.save(o);
    return o;
  }
  async save(o: Occurrence) {
    const c = await this.pool.connect();
    try {
      await c.query('begin');
      await c.query(
        `insert into occurrences (protocol, category, risk, status, description, neighborhood, geom, photo_url, resolution_photo_url,
           reporter_name, assignee, confirmations, created_at, updated_at, resolved_at)
         values ($1,$2,$3,$4,$5,$6,ST_SetSRID(ST_MakePoint($7,$8),4326)::geography,$9,$10,$11,$12,$13,$14,$15,$16)
         on conflict (protocol) do update set status=$4, description=$5, resolution_photo_url=$10, assignee=$12,
           confirmations=$13, updated_at=$15, resolved_at=$16`,
        [o.protocol, o.category, o.risk, o.status, o.description, o.neighborhood, o.lng, o.lat, o.photoUrl ?? null,
         o.resolutionPhotoUrl ?? null, o.reporterName ?? null, o.assignee ?? null, o.confirmations, o.createdAt, o.updatedAt, o.resolvedAt ?? null]);
      await c.query('delete from occurrence_history where protocol = $1', [o.protocol]);
      for (const h of o.history) {
        await c.query('insert into occurrence_history (protocol, status, at, note, by) values ($1,$2,$3,$4,$5)',
          [o.protocol, h.status, h.at, h.note ?? null, h.by ?? null]);
      }
      await c.query('commit');
    } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
  }
}
