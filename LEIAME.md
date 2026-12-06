# App Paredes de Concreto – Etapa 1 (piloto)

- `web/` – app (React + TypeScript + Vite, PWA instalável e offline)
  - `src/engine/` – motor de planejamento (sequência por fases, platibanda, calendário, curva, tendência, cronograma por jogo)
  - `src/telas/` – telas
  - `src/store.ts` – dados salvos no aparelho (será trocado pelo Supabase)
- `db/001_schema_etapa1.sql` – banco de dados (PostgreSQL/Supabase)
- `scripts/teste.ts` – teste do motor com a Santa Chiara (`npx tsx scripts/teste.ts`)

Rodar: `cd web && npm install && npm run dev`
