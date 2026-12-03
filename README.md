# Grand Gallery — website + waitlist

Site one-page (EN/PT) da Grand Gallery com a waitlist do **Assalto ao Carnaval (30/01/2027)**, programa de promotores e painel de admin.
Especificação completa: [docs/PROMPT.md](docs/PROMPT.md). Este repositório implementa a **Fase 1**.

## Stack

Astro 5 · TypeScript · Tailwind 4 · React (só no formulário) · GSAP + Lenis · Netlify (Functions) · Postgres (Neon / Netlify DB) com Drizzle · Resend · Cloudflare Turnstile · Plausible.

## Correr localmente (WSL / Linux / macOS)

```bash
pnpm install
pnpm dev            # http://localhost:4321
```

Não precisas de configurar nada para desenvolver:
- **Base de dados:** sem `DATABASE_URL`, usa um Postgres embutido (PGlite) em `./.data` e aplica as migrações sozinho **quando o servidor arranca**. Depois de chegar uma migração nova (pasta `drizzle/`), **reinicia o `pnpm dev`**. Se não o fizeres, aparece `column "…" does not exist`. Para recomeçar do zero: `rm -rf .data`.
  - Nunca corras dois servidores sobre a mesma pasta `.data` (o PGlite só aceita um processo). Para um segundo servidor ou para testes: `PGLITE_DIR=/tmp/gg-test pnpm dev --port 4399`.
  - Se o teu `.env` tiver `SHEETS_WEBHOOK_URL`, as inscrições locais vão para essa folha. Para testar sem isso: `SHEETS_WEBHOOK_URL= SHEETS_SECRET= pnpm dev`.
- **Emails:** sem `RESEND_API_KEY`, os emails (com os links de confirmação e de login) são impressos no terminal.
- **Turnstile:** sem chaves, usa as chaves de teste da Cloudflare, que passam sempre.

Para testar o admin localmente: abre `/admin/login`, escreve `info@grandgallery.pt` e copia o link que aparece no terminal.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Build de produção (Netlify) |
| `pnpm check` | Verificação de tipos |
| `pnpm test` | Testes unitários (normalização de emails, i18n, vocabulário proibido) |
| `bash scripts/smoke.sh` | Teste ponta-a-ponta da waitlist, referral, Story, admin e unsubscribe (com `pnpm dev > /tmp/gg-dev.log 2>&1` a correr) |
| `node scripts/screens.mjs` | Screenshots de todas as secções (desktop e mobile) com Playwright |
| `pnpm media` | Regera os recortes do logo e as imagens otimizadas a partir de `images/` |
| `pnpm db:generate` | Gera uma migração depois de mudares `src/lib/db/schema.ts` |
| `pnpm db:migrate` | Aplica as migrações na base de produção (precisa de `DATABASE_URL`) |

## Promotores

- Quem marca "Quero ser promoter" aparece em `/admin/promoters` como **pendente**.
- **Aprovar** (só para quem já confirmou o email) envia uma única vez o email de promotor: página privada `/me`, link pessoal `/w/<código>`, ranking e condições. A pessoa passa a aparecer no ranking público.
- **Rejeitar** não envia nada, e a pessoa não aparece no ranking.
- Ranking público: `/promoters` · `/pt/promoters`. Mostra só promotores aprovados, com nome abreviado ("Ana S."), por amigos confirmados. A CDN da Netlify guarda a página em cache durante 5 minutos.

## Pôr em produção (Netlify + grandgallery.pt)

> **Antes de cada deploy que traga migrações novas** (pasta `drizzle/`), corre `pnpm db:migrate` com o `DATABASE_URL` de produção. As migrações só acrescentam colunas, por isso podem correr antes do deploy sem partir a versão que está online.

1. Cria um repositório Git com este projeto e liga-o na Netlify (**Add new site → Import from Git**). O `netlify.toml` já define o build.
2. **Base de dados:** ativa o **Netlify DB** (que define `NETLIFY_DATABASE_URL`) ou cria uma base no Neon e define `DATABASE_URL`. Depois corre `pnpm db:migrate` uma vez, com essa variável no ambiente.
3. **Variáveis de ambiente** na Netlify (ver `.env.example`):
   - `SESSION_SECRET`: gera com `openssl rand -hex 32`
   - `PUBLIC_SITE_URL=https://grandgallery.pt`
   - `ADMIN_EMAIL=info@grandgallery.pt`
   - `RESEND_API_KEY` e `EMAIL_FROM`: antes, verifica o domínio no Resend (SPF, DKIM e DMARC no DNS do grandgallery.pt)
   - `PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`: cria um widget em Cloudflare → Turnstile para `grandgallery.pt`
   - `PUBLIC_PLAUSIBLE_DOMAIN=grandgallery.pt` (opcional)
   - `SHEETS_WEBHOOK_URL` e `SHEETS_SECRET` (opcional): cópia de todas as inscrições num Google Sheet (com a coluna "Email confirmado"), em tempo real e com reescrita horária. Configuração em [scripts/google-sheets/README.md](scripts/google-sheets/README.md)
4. **Domínio:** em Netlify → Domain management, adiciona `grandgallery.pt` e aponta o DNS.
5. Em produção, o site **recusa arrancar as funções** se faltar a base de dados, o `SESSION_SECRET`, o Resend ou o Turnstile. Isto é de propósito: evita lançar com dados de teste.

## Editar conteúdos (até existir o CMS, na Fase 2)

- **Textos EN/PT:** `src/i18n/en.ts` e `src/i18n/pt.ts`. Os testes falham se faltar uma tradução ou se aparecer vocabulário proibido.
- **Capítulos, datas, preços das fases, link do Shotgun, redes sociais:** `src/config/site.ts`.
  - Quando houver link do Shotgun, preenche `shotgunUrl` e muda `salesStatus` para `'onSale'`. Os CTAs passam sozinhos para "Comprar bilhete".
- **Textos legais (rascunho, por rever):** `src/i18n/legal.ts`. Falta preencher `{{RESPONSAVEL_NOME_NIF_MORADA}}`.

## Como funciona a waitlist

- **Formulário:** Turnstile, honeypot, rate limit por IP e por email, e bloqueio silencioso de emails descartáveis. A resposta é sempre igual, para não revelar quem já está na lista.
- **Double opt-in:** só quem confirma o email entra na lista e conta para os promotores.
- **Posição:** ordem de confirmação, menos 10 lugares por cada amigo confirmado (`referralBoost`). Inscrições do mesmo IP que o promotor ficam **sinalizadas** e não contam até revisão.
- **`/w/<código>`:** guarda o código do promotor durante 30 dias e abre `/waitlist`.
- **`/me`:** página pessoal (sessão por cookie, login por magic link) com a posição, o link, botões de partilha e a imagem para Instagram Story (`/api/story.png`).
- **Ganhos de 1 € por amigo que compra bilhete:** a Fase 3 liga as vendas do Shotgun. Por agora `/me` mostra 0 €.
- **Admin (`/admin`):** só `ADMIN_EMAIL` recebe o link de login (válido 15 minutos e de uso único). Tem KPIs, origem/zona/capítulo/idade, top promotores, tabela com filtros e exportação CSV. As ações ficam no `audit_log`.

## Estrutura

```
src/
  config/site.ts         capítulos, estado de vendas, links (→ Sanity na Fase 2)
  i18n/                  textos EN/PT + legais
  components/scenes/     secções da one-page (Hero, About, Experience, Chapters, Waitlist, FAQ, Contact, Photos)
  components/waitlist/   formulário (React)
  scripts/site.ts        Lenis, transições entre secções, scrollspy, menu, idioma, contagem, analytics
  lib/                   db, waitlist, email, crypto, admin, rate-limit, turnstile
  pages/                 rotas (EN em /, PT em /pt) + /api/*
drizzle/                 migrações SQL
scripts/                 media, smoke test, screenshots
images/                  originais usados pelo `pnpm media` (colagem do logo, fotos do Assalto ao Carnaval)
docs/                    especificação (PROMPT.md), TODO, planos de SEO e Google Sheets, media a produzir
.github/workflows/       CI: tipos, testes e build em cada push e PR
```

## Próximas fases

Ver [docs/PROMPT.md §14](docs/PROMPT.md): Fase 2 (Sanity CMS), Fase 3 (Shotgun + pagamentos aos promotores), Fase 4 (galerias de fotos).
