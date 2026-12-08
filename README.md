# Radar Beira — Conselho Municipal da Beira (CMB)

**Radar Beira** mostra o que está a acontecer na cidade em tempo real: mapa, heatmap e priorização inteligente. Cidadãos reportam problemas urbanos (web e app) e o CMB gere, prioriza e despacha.

```
packages/shared   regras de negócio partilhadas (categorias, estados, score de prioridade, geo, seed)
apps/api          Node + Express + Socket.IO + uploads + PostgreSQL/PostGIS (fallback JSON local)
apps/web          React 18 + Vite + Tailwind + Leaflet (portal público + painel CMB)
apps/mobile       React Native (Expo) com mapa, câmara, GPS, fila offline e tempo real
database/         schema.sql (PostGIS, índice GIST) e seed.sql (20 ocorrências)
```

## Requisitos
Node.js 20+, npm 10+. Opcional: Docker (PostGIS). Para o mobile: app **Expo Go** ou emulador.

## 1. Instalar
```bash
npm install
```

## 2. Credenciais
Copie `.env.example` para `.env` na raiz e preencha os valores. O ficheiro `.env` fica só na sua máquina. A API não arranca sem `ADMIN_EMAIL` e `ADMIN_PASSWORD`.

## 3. API (porta 4000)
```bash
npm run dev:api
```
Sem `DATABASE_URL`, a API usa o **fallback local** (memória + `apps/api/data/db.json`) já com as 20 ocorrências de demonstração. Com PostgreSQL/PostGIS, suba a base com `docker compose up -d db` e defina `DATABASE_URL` no `.env` com o utilizador e a palavra-passe desse ficheiro.
O `schema.sql` e o `seed.sql` são aplicados automaticamente na primeira criação do contentor. Para regenerar o seed: `npm run db:seed-sql`.

## 4. Web (porta 5173)
```bash
npm run dev:web
```
- Portal público: `http://localhost:5173/` (mapa, reportar, acompanhar protocolo).
- Painel CMB: `http://localhost:5173/#/admin` — use o email e a palavra-passe definidos em `.env`.
- O Vite faz proxy de `/api`, `/uploads` e `/socket.io` para a API (`VITE_PROXY_TARGET` altera o destino).

## 5. Mobile (Expo)
```bash
EXPO_PUBLIC_API_URL=http://192.168.0.10:4000 npm run dev:mobile
```
Use o IP da sua máquina. Leia o QR code com o Expo Go (telemóvel e computador na mesma rede). No emulador Android use `http://10.0.2.2:4000`.
Sem internet, o reporte é guardado em `AsyncStorage` e enviado automaticamente quando a ligação volta (e a cada 30 s).

## 6. Tudo com Docker
```bash
docker compose up --build
```
Web em `http://localhost:8080`, API em `http://localhost:4000`, PostGIS em `5432`.

## Regras de negócio
**Categorias:** `ENCHANTES_DRENAGEM`, `CONTENTORES_LIXO`, `VIAS_BURACOS`, `ILUMINACAO`, `SANEAMENTO`.
**Estados:** `RECEBIDO`, `EM_ANALISE`, `ATRIBUIDO`, `EM_EXECUCAO`, `RESOLVIDO`, `REJEITADO_DUPLICADO`.

**Score (0–100)** — `packages/shared/src/priority.ts` (`calculatePriorityScore`):

| Componente | Pontos |
|---|---|
| Categoria (máx. 25) | Enchentes 25 · Saneamento 22 · Vias 20 · Lixo 16 · Iluminação 14 |
| Risco (máx. 35) | Crítico 35 · Alto 22 · Moderado 10 |
| Confirmações ≤ 50 m, mesma categoria (máx. 25) | +5 por confirmação |
| Tempo em aberto (máx. 15) | 0–24 h = 0 · 24–48 h = 5 · 48–72 h = 10 · >72 h = 15 |

Faixas: 80–100 **Crítica** (vermelho) · 55–79 **Alta** (laranja) · 30–54 **Média** (amarelo) · 0–29 **Baixa** (azul).
"Confirmações ≤ 50 m" = confirmações explícitas ("Eu também vejo aqui") das ocorrências abertas da mesma categoria nesse raio, mais cada reporte vizinho adicional.

## API
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/occurrences` | Lista com score, ordenada por prioridade |
| GET | `/api/occurrences/:protocolo` | Consulta (ex.: `BEI-2026-0001`) |
| POST | `/api/occurrences` | Novo reporte (multipart, campo `photo`) |
| POST | `/api/occurrences/:protocolo/confirm` | "Eu também vejo aqui" |
| POST | `/api/auth/login` | Login do administrador |
| PATCH | `/api/occurrences/:protocolo/status` | Troca de estado + equipa + foto `resolutionPhoto` (admin) |
| GET | `/api/stats` · `/api/health` | Resumo e estado do serviço |

Tempo real: evento Socket.IO `occurrences:sync` (lista completa recalculada) e `occurrence:event`.

## Notas
- As coordenadas dos bairros são aproximadas (demonstração). Valide-as com a cartografia oficial do CMB.
- Mapas: OpenStreetMap (Leaflet na web, `react-native-maps` no mobile; o Google Maps no Android exige chave de API no `app.json`).
- Autenticação do painel simples (credenciais só por variável de ambiente, token em memória). Em produção use HTTPS e um provedor de identidade. Nunca publique o ficheiro `.env`.
- Verificações: `npm run typecheck` e `npm run build`.
