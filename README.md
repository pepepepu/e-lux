# e-lux

Monorepo (npm workspaces) com:

- `backend/`: Node.js + TypeScript + Fastify + Prisma 7 (Neon Postgres), deploy no Render
- `frontend/`: React + TypeScript + Vite

Requer **Node.js 22.12+**.

## Primeira execução

```bash
# 1. Instalar dependências (gera o Prisma Client automaticamente via postinstall)
npm install

# 2. Variáveis de ambiente
cp backend/.env.example backend/.env     # preencha as URLs do Neon e o JWT_SECRET
cp frontend/.env.example frontend/.env

# 3. Criar as tabelas no Neon e popular com dados de exemplo
npm run prisma:migrate -- --name init
npm run prisma:seed

# 4. Subir back + front
npm run dev
```

- API: http://localhost:3333/health e http://localhost:3333/health/db
- Front: http://localhost:5173 (a tela inicial mostra o status da API e do banco)

## Scripts

| Onde       | Script                    | O que faz                                        |
| ---------- | ------------------------- | ------------------------------------------------ |
| raiz       | `npm run dev`             | back e front juntos                              |
| raiz       | `npm run build`           | build dos dois                                   |
| raiz       | `npm run typecheck`       | checagem de tipos dos dois                       |
| backend    | `npm run dev`             | servidor com hot reload (tsx watch)              |
| backend    | `npm run build` / `start` | gera client + empacota em `dist/` / roda o build |
| backend    | `npm run prisma -- <cmd>` | qualquer comando do Prisma CLI                   |
| backend    | `npm run prisma:generate` | gera o Prisma Client em `src/generated/prisma`   |
| backend    | `npm run prisma:migrate`  | cria e aplica migration (dev)                    |
| backend    | `npm run prisma:deploy`   | aplica migrations pendentes (produção)           |
| backend    | `npm run prisma:studio`   | interface visual do banco                        |
| backend    | `npm run prisma:seed`     | categorias (+ professor do .env, se definido)    |
| backend    | `npm run user:role -- email TEACHER` | define o papel de uma conta          |
| backend    | `npm test`                | testes do motor de progresso                     |
| frontend   | `npm run dev` / `build`   | Vite                                             |

Rode um script de workspace a partir da raiz com `-w`, por ex.: `npm run prisma:studio -w backend`.

## Conexões com o Neon

- `DATABASE_URL` (**pooled**, host com `-pooler`): usada pelo servidor em runtime, via `@prisma/adapter-neon`.
- `DATABASE_URL_UNPOOLED` (**direta**): usada pelo Prisma CLI (migrate, studio, seed), configurada em `backend/prisma.config.ts`.

## Deploy do front-end na Vercel

O `vercel.json` na raiz já configura tudo (monorepo):

- **Root Directory:** deixe a raiz do repositório (o `vercel.json` aponta para `frontend/`)
- Instala só o workspace do front (`npm install --workspace=frontend`) e publica `frontend/dist`
- **Variável obrigatória:** `VITE_API_URL` = URL da API (ex.: `https://e-lux-api.onrender.com`)
- Cabeçalhos de segurança (CSP, HSTS, nosniff, sem iframe) e cache longo para `/assets`
- No back-end, inclua a URL da Vercel em `CORS_ORIGIN` (separe várias por vírgula)

A CSP libera `connect-src https:` para qualquer API HTTPS. Para fechar mais, troque por
`connect-src 'self' https://SUA-API.onrender.com` no `vercel.json`.

## Deploy do back-end no Render (Web Service)

- Root directory: `backend`
- Build command: `npm install --include=dev && npm run prisma:deploy && npm run build`
  (`--include=dev`: com `NODE_ENV=production` o npm pularia o Prisma CLI e o tsup, que o build usa)
- Start command: `npm start`
- Health check path: `/health`
- Variáveis: as mesmas do `.env.example` (com `NODE_ENV=production` e `CORS_ORIGIN` apontando para o front publicado)

## Estrutura

```
backend/
  prisma/            schema.prisma, migrations/, seed.ts
  prisma.config.ts   conexão do CLI (Prisma 7)
  src/
    server.ts        bootstrap + graceful shutdown
    app.ts           plugins e registro de rotas
    env.ts           validação das env vars (Zod)
    lib/             prisma, hash (argon2id), erros de domínio
    plugins/         auth (JWT + authenticate/requireRole), error handler
    modules/         um diretório por domínio (auth, courses, progress, ...)
    generated/       Prisma Client (gerado, fora do git)
frontend/
  src/
    api/client.ts    fetch com JWT e tratamento de erro
    auth/            (próxima etapa) contexto de autenticação e rotas protegidas
    pages/           auth/, student/, teacher/
    components/      (próximas etapas) renderizador de Markdown, listas ordenáveis
```
