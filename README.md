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

Para testar o admin localmente: abre `/login` (botão **Log in** no canto superior direito), escreve o `ADMIN_EMAIL` e copia o link que aparece no terminal.

## Login e páginas privadas

- **Uma só página de login:** `/login` · `/pt/login`. O email decide a conta:
  - o `ADMIN_EMAIL` recebe o link de admin (15 minutos, uso único);
  - quem está na lista recebe um link (30 minutos, uso único) para a sua página;
  - quem ainda não confirmou recebe outra vez o email de confirmação.

  A resposta é sempre igual, para não revelar quem tem conta. O endpoint é `POST /api/login`.
- **Código temporário no URL.** Cada login gera um código novo, de 16 caracteres, que fica guardado no cookie de sessão. As páginas privadas só existem com esse código no início do URL:

  | Página | Quem pode abrir | Duração do código |
  |---|---|---|
  | `/<código>/admin`, `/<código>/admin/waitlist`, `/<código>/admin/promoters` | Só o admin | 12 horas |
  | `/<código>/cliente/<client_code>` (PT: `/pt/<código>/…`) | O próprio cliente e o admin (por exemplo, para ler o QR à porta) | 7 dias |
  | `/<código>/promotor/<ref_code>` | Só o próprio promotor aprovado. Quem pediu e ainda não foi aprovado é cliente | 7 dias |
  | `/<código>/promoters` | Promotores aprovados e o admin | 7 dias |

- **Uma página só abre se o código do URL for o do cookie desse browser.** Um URL copiado, um screenshot ou um URL antigo no histórico não abre nada: vai para `/login`.
- Quando o código expira, é preciso pedir um link novo em `/login`. Cada login gera um código novo.
- Os botões dos emails (boas-vindas, "um amigo juntou-se", aprovação de promotor) são links de login de uso único, válidos 7 dias. Levam para a página da pessoa com um código novo.
- Os endereços antigos sem código (`/admin`, `/cliente/…`, `/promotor/…`, `/promoters`, `/me`, `/admin/login`) redirecionam para a página com o código de quem tem sessão nesse browser, ou para `/login` se não houver sessão.
- O QR do cliente aponta para `/cliente/<client_code>`, sem código. Lido pelo admin, abre a página do cliente com o código do admin.
- Quem tem sessão e abre uma página que não é sua é enviado para a sua própria página.
- A lógica está em `src/lib/login.ts`, `src/lib/client-access.ts` e `src/lib/promoter-access.ts`. As páginas estão em `src/pages/[s]/` e `src/pages/pt/[s]/`.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Build de produção (Netlify) |
| `pnpm check` | Verificação de tipos |
| `pnpm test` | Testes unitários (normalização de emails, i18n, vocabulário proibido) |
| `bash scripts/smoke.sh` | Teste ponta-a-ponta da waitlist, referral, Story, admin e unsubscribe (com o servidor arrancado como diz o topo do script: limites de tentativas ligados, sem envio de emails) |
| `node scripts/screens.mjs` | Screenshots de todas as secções (desktop e mobile) com Playwright |
| `pnpm media` | Regera os recortes do logo e as imagens otimizadas a partir de `images/` |
| `pnpm db:generate` | Gera uma migração depois de mudares `src/lib/db/schema.ts` |
| `pnpm db:migrate` | Aplica as migrações na base de produção (precisa de `DATABASE_URL`) |

## Promotores

- Quem marca "Quero ser promoter" aparece em `/admin/promoters` como **pendente**.
- **Aprovar** (só para quem já confirmou o email) envia uma única vez o email de promotor: página privada `/promotor/<código>`, link pessoal `/w/<código>`, ranking e condições. A pessoa passa a aparecer no ranking.
- **Rejeitar** não envia nada, e a pessoa não aparece no ranking.
- Área de promotores: `/promoters` · `/pt/promoters`. É privada: só promotores aprovados e o admin. Tem o ranking ao vivo (nome abreviado, "Ana S."), prémios, comissões e o kit.

## Pôr em produção (Netlify + grandgallery.pt)

> **Antes de cada deploy que traga migrações novas** (pasta `drizzle/`), corre `pnpm db:migrate` com o `DATABASE_URL` de produção. As migrações que só acrescentam colunas podem correr antes do deploy sem partir a versão que está online.
>
> **Exceção, `0006_drop_legacy_zone_age`:** esta migração apaga as colunas `zone` e `age_range`, e a versão antiga do site ainda as lê. O `pnpm db:migrate` aplica todas as migrações pendentes de uma vez, por isso, neste deploy, faz **primeiro o deploy e logo a seguir** o `pnpm db:migrate`. Entre um e outro, as inscrições podem falhar durante uns segundos (o código novo precisa das colunas da 0004 e da 0005). Faz isto a uma hora com pouco tráfego.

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
- **Páginas pessoais** (sessão por cookie, login por magic link em `/login`):
  - cliente: `/cliente/<client_code>`, com o QR;
  - promotor: `/promotor/<ref_code>`, com o link, o termómetro, os ganhos e a imagem para Instagram Story (`/api/story.png`).
- **Vendas e comissões:** a Fase 3 liga as vendas do Shotgun (tabela `ticket_sales`). Por agora os promotores veem 0 bilhetes.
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
