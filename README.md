# Grand Gallery — website + waitlist

Site one-page (EN/PT) da Grand Gallery com a waitlist do **Assalto ao Carnaval (30/01/2027)**, programa de promotores e painel de admin.
Especificação completa: [docs/PROMPT.md](docs/PROMPT.md). Este repositório implementa a **Fase 1**.

## Stack

Astro 7 · TypeScript · Tailwind 4 · React (só no formulário) · GSAP + Lenis · Cloudflare Workers (plano grátis) · D1 (SQLite) com Drizzle · Resend · Cloudflare Turnstile · Plausible.

## Correr localmente (WSL / Linux / macOS)

```bash
pnpm install
pnpm db:migrate:local   # cria a base local; repete depois de cada migração nova (pasta migrations/)
pnpm dev                # http://localhost:4321, no motor da Cloudflare
```

Não precisas de configurar mais nada para desenvolver (detalhes em [docs/cloudflare.md](docs/cloudflare.md)):
- **Base de dados:** uma D1 local em `.wrangler/state`. Para recomeçar do zero: `rm -rf .wrangler/state && pnpm db:migrate:local`.
  - Se aparecer `no such table` ou `no such column`, falta correr `pnpm db:migrate:local`.
  - O Worker lê as variáveis do `.env`, não da linha de comando. Se o teu `.env` tiver `SHEETS_WEBHOOK_URL`, as inscrições locais vão para essa folha.
- **Emails:** sem `RESEND_API_KEY` no `.env`, os emails (com os links de confirmação e de login) são impressos no terminal. Com a chave, são enviados de verdade.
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
| `pnpm build` | Build de produção (a publicação é feita pela Cloudflare a partir do GitHub: [docs/cloudflare.md](docs/cloudflare.md)) |
| `pnpm preview` | Build + `wrangler dev`, para ver a build localmente |
| `pnpm check` | Verificação de tipos |
| `pnpm test` | Testes unitários (normalização de emails, i18n, vocabulário proibido) |
| `bash scripts/smoke.sh` | Teste ponta-a-ponta da waitlist, referral, Story, admin e unsubscribe (com o servidor arrancado como diz o topo do script: limites de tentativas ligados, sem envio de emails) |
| `node scripts/screens.mjs` | Screenshots de todas as secções (desktop e mobile) com Playwright |
| `pnpm media` | Regera os recortes do logo e as imagens otimizadas a partir de `images/` |
| `pnpm db:generate` | Gera uma migração em `migrations/` depois de mudares `src/lib/db/schema.ts` |
| `pnpm db:migrate:local` / `pnpm db:migrate:remote` | Aplica as migrações à base local / de produção |
| `npx wrangler d1 execute DB --remote --command "SELECT …"` | Consulta à base de produção |
| `pnpm db:import-from-postgres` | Cópia única dos dados do Postgres do Netlify para a D1 (dia da mudança) |

## Promotores

- Quem marca "Quero ser promoter" aparece em `/admin/promoters` como **pendente**.
- **Aprovar** (só para quem já confirmou o email) envia uma única vez o email de promotor: página privada `/promotor/<código>`, link pessoal `/w/<código>`, ranking e condições. A pessoa passa a aparecer no ranking.
- **Rejeitar** não envia nada, e a pessoa não aparece no ranking.
- Área de promotores: `/promoters` · `/pt/promoters`. É privada: só promotores aprovados e o admin. Tem o ranking ao vivo (nome abreviado, "Ana S."), prémios, comissões e o kit.

## Pôr em produção (Cloudflare + grandgallery.pt)

O site corre num Cloudflare Worker (plano grátis) com a base de dados D1. A configuração, os segredos, a publicação a partir do GitHub e a mudança a partir do Netlify estão em **[docs/cloudflare.md](docs/cloudflare.md)**.

Em produção, sem `SESSION_SECRET`, `PASSWORD_PEPPER` ou `RESEND_API_KEY`, os pedidos que precisam deles (login, inscrição, emails) **dão erro** em vez de usar valores de teste. É de propósito.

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
  - promotor: `/promotor/<ref_code>`, com o link, o termómetro, os ganhos e a imagem para Instagram Story (desenhada no browser, `src/scripts/story.ts`).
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
migrations/              migrações SQL da base D1 (pnpm db:migrate:local / :remote)
scripts/                 media, smoke test, screenshots
images/                  originais usados pelo `pnpm media` (colagem do logo, fotos do Assalto ao Carnaval)
docs/                    especificação (PROMPT.md), TODO, planos de SEO e Google Sheets, media a produzir
.github/workflows/       CI: tipos, testes e build em cada push e PR
```

## Próximas fases

Ver [docs/PROMPT.md §14](docs/PROMPT.md): Fase 2 (Sanity CMS), Fase 3 (Shotgun + pagamentos aos promotores), Fase 4 (galerias de fotos).
