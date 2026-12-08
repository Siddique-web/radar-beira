import cors from 'cors';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import multer from 'multer';
import path from 'path';
import { Server } from 'socket.io';
import {
  APP_NAME, CATEGORIES, CONFIRM_RADIUS_METERS, NEIGHBORHOODS, RISKS, RISK_META, STATUSES, applyConfirmation, applyStatus, computeAll, haversineMeters, isOpenStatus, isValidProtocol, nearestNeighborhood,
  summarize, type Category, type NewOccurrenceInput, type Occurrence, type Risk, type Status
} from '@beira/shared';
import { MemoryStore, PgStore, type Store } from './store';

function loadEnvFile(file: string) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.resolve(__dirname, '../../../.env'));

const onVercel = process.env.VERCEL === '1';
const PORT = Number(process.env.PORT ?? 4000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'siddiquerego08@gmail.com').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '4ugu$t0reg0';
const UPLOAD_DIR = onVercel ? path.join('/tmp', 'radar-beira-uploads') : path.resolve(__dirname, '../uploads');
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const DATA_FILE = process.env.DATA_FILE ?? (onVercel ? path.join('/tmp', 'radar-beira-db.json') : path.resolve(__dirname, '../data/db.json'));
try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) { console.warn('Pasta de uploads indisponível:', (e as Error).message); }

async function createStore(): Promise<Store> {
  if (process.env.DATABASE_URL) {
    try {
      const s = await PgStore.connect(process.env.DATABASE_URL);
      console.log('✔ PostgreSQL/PostGIS ligado');
      return s;
    } catch { console.warn('✖ PostgreSQL indisponível, a usar fallback local JSON.'); }
  }
  console.log('ℹ Fallback local (memória + JSON):', DATA_FILE);
  return new MemoryStore(DATA_FILE);
}

const ah = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler => (req, res, next) => { fn(req, res).catch(next); };
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

const EXT_OK = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic']);
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXT_OK.has(ext) ? ext : '.jpg'}`);
    }
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith('image/'))
});

function nearestOpen(all: Occurrence[], input: NewOccurrenceInput): Occurrence | undefined {
  return all
    .filter((o) => o.category === input.category && isOpenStatus(o.status) && haversineMeters(o, input) <= CONFIRM_RADIUS_METERS)
    .sort((a, b) => haversineMeters(a, input) - haversineMeters(b, input))[0];
}

function parseNewInput(body: Record<string, unknown>): NewOccurrenceInput {
  const category = String(body.category) as Category;
  const risk = String(body.risk) as Risk;
  const lat = Number(body.lat), lng = Number(body.lng);
  const description = String(body.description ?? '').trim();
  if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Categoria inválida.');
  if (!RISKS.includes(risk)) throw new HttpError(400, 'Nível de risco inválido.');
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpError(400, 'Localização inválida.');
  if (description.length < 5) throw new HttpError(400, 'Descreva a ocorrência (mínimo 5 caracteres).');
  const nbRaw = String(body.neighborhood ?? '');
  const neighborhood = NEIGHBORHOODS.some((n) => n.name === nbRaw) ? nbRaw : nearestNeighborhood(lat, lng);
  const reporterName = String(body.reporterName ?? '').trim().slice(0, 80) || undefined;
  return { category, risk, lat, lng, neighborhood, description: description.slice(0, 1000), reporterName };
}

const app = express();
const hits = new Map<string, number[]>();
let storePromise: Promise<Store> | undefined;
const readyStore = () => (storePromise ??= createStore());
let io: Server | undefined;

function issueToken() {
  const body = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 3_600_000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_PASSWORD).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function tokenValid(header: string) {
  if (!ADMIN_PASSWORD) return false;
  const token = header.replace(/^Bearer\s+/i, '');
  const dot = token.indexOf('.');
  if (dot < 1) return false;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', ADMIN_PASSWORD).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as { exp?: number };
    return typeof data.exp === 'number' && data.exp > Date.now();
  } catch { return false; }
}

const publish = async (type: 'created' | 'status' | 'confirmed', protocol: string, status?: Status) => {
  if (!io) return;
  io.emit('occurrences:sync', computeAll(await (await readyStore()).all()));
  io.emit('occurrence:event', { type, protocol, status });
};
const rateLimit: RequestHandler = (req, _res, next) => {
  const now = Date.now();
  const arr = (hits.get(req.ip ?? 'x') ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= 20) return next(new HttpError(429, 'Demasiados pedidos. Tente novamente dentro de um minuto.'));
  arr.push(now); hits.set(req.ip ?? 'x', arr); next();
};
const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!tokenValid(req.headers.authorization ?? '')) return next(new HttpError(401, 'Sessão expirada. Inicie sessão novamente.'));
  next();
};

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/uploads/:file', (req, res, next) => {
    const file = path.join(UPLOAD_DIR, path.basename(String(req.params.file)));
    if (!fs.existsSync(file)) return next();
    res.sendFile(file);
  });
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
  app.use('/demo', express.static(path.join(PUBLIC_DIR, 'demo')));

  app.get('/api/health', ah(async (_req, res) => { const store = await readyStore(); res.json({ ok: true, store: store.kind, time: new Date().toISOString() }); }));

  app.get('/api/occurrences', ah(async (_req, res) => { res.json(computeAll(await (await readyStore()).all())); }));
  app.get('/api/stats', ah(async (_req, res) => { res.json(summarize(computeAll(await (await readyStore()).all()))); }));

  app.get('/api/occurrences/:protocol', ah(async (req, res) => {
    const p = String(req.params.protocol).toUpperCase().trim();
    if (!isValidProtocol(p)) throw new HttpError(400, 'Formato de protocolo inválido. Exemplo: BEI-2026-0001.');
    const all = await (await readyStore()).all();
    const found = computeAll(all).find((o) => o.protocol === p);
    if (!found) throw new HttpError(404, 'Protocolo não encontrado.');
    res.json(found);
  }));

  app.post('/api/occurrences', rateLimit, upload.single('photo'), ah(async (req, res) => {
    const input = parseNewInput(req.body);
    const store = await readyStore();
    const all = await store.all();
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const target = nearestOpen(all, input);
    if (target) {
      const before = computeAll(all).find((x) => x.protocol === target.protocol)!;
      const at = new Date().toISOString();
      const raised = RISK_META[input.risk].points > RISK_META[target.risk].points;
      const note = raised
        ? `Cidadão reforçou este local e elevou o risco para ${RISK_META[input.risk].label}.`
        : 'Cidadão confirmou o mesmo problema neste local.';
      let next: Occurrence = {
        ...applyConfirmation(target),
        risk: raised ? input.risk : target.risk,
        photoUrl: target.photoUrl ?? photoUrl,
        history: [...target.history, { status: target.status, at, note, by: input.reporterName }]
      };
      await store.save(next);
      await publish('confirmed', next.protocol);
      const computed = computeAll(await store.all()).find((x) => x.protocol === next.protocol)!;
      return res.status(200).json({ ...computed, reinforced: true, pointsAdded: computed.priority.score - before.priority.score, previousScore: before.priority.score });
    }
    const o = await store.create(input, photoUrl);
    await publish('created', o.protocol);
    const computed = computeAll(await store.all()).find((x) => x.protocol === o.protocol);
    if (!computed) throw new HttpError(500, 'Não foi possível calcular a prioridade.');
    res.status(201).json({ ...computed, reinforced: false, pointsAdded: computed.priority.score, previousScore: 0 });
  }));

  app.post('/api/occurrences/:protocol/confirm', rateLimit, ah(async (req, res) => {
    const store = await readyStore();
    const o = await store.get(String(req.params.protocol).toUpperCase());
    if (!o) throw new HttpError(404, 'Ocorrência não encontrada.');
    await store.save(applyConfirmation(o));
    await publish('confirmed', o.protocol);
    res.json(computeAll(await store.all()).find((x) => x.protocol === o.protocol));
  }));

  app.post('/api/auth/login', (req, res) => {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return res.status(503).json({ error: 'Defina ADMIN_EMAIL e ADMIN_PASSWORD no ambiente.' });
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Credenciais inválidas.' });
    res.json({ token: issueToken(), user: { email: ADMIN_EMAIL, name: 'Administrador CMB' } });
  });

  app.patch('/api/occurrences/:protocol/status', requireAdmin, upload.single('resolutionPhoto'), ah(async (req, res) => {
    const status = String(req.body.status) as Status;
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Estado inválido.');
    const store = await readyStore();
    const o = await store.get(String(req.params.protocol).toUpperCase());
    if (!o) throw new HttpError(404, 'Ocorrência não encontrada.');
    const updated = applyStatus(o, {
      status, note: String(req.body.note ?? '').trim().slice(0, 500) || undefined,
      assignee: String(req.body.assignee ?? '').trim() || undefined, by: 'Administrador CMB',
      resolutionPhotoUrl: req.file ? `/uploads/${req.file.filename}` : undefined
    });
    await store.save(updated);
    await publish('status', o.protocol, status);
    res.json(computeAll(await store.all()).find((x) => x.protocol === o.protocol));
  }));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err instanceof multer.MulterError) return res.status(400).json({ error: `Upload inválido: ${err.message}` });
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

if (!onVercel) {
  const server = http.createServer(app);
  io = new Server(server, { cors: { origin: '*' } });
  io.on('connection', async (socket) => { socket.emit('occurrences:sync', computeAll(await (await readyStore()).all())); });
  server.listen(PORT, () => console.log(`${APP_NAME} API em http://localhost:${PORT}`));
}

export default app;
