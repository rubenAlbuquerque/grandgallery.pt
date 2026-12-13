# Cloudflare: alojamento do site (plano grátis)

O site corre como um **Cloudflare Worker** (código do servidor + ficheiros estáticos) com uma base de dados **D1** (SQLite da Cloudflare). Este documento explica a configuração, o desenvolvimento local e a mudança a partir do Netlify.

Ficheiros principais:

| Ficheiro | Para que serve |
|---|---|
| `wrangler.jsonc` | Configuração do Worker: nome, base de dados, tarefa horária, variáveis públicas |
| `src/worker.ts` | Entrada do Worker: pedidos do site e tarefa horária (cópia para o Google Sheets, desligada) |
| `migrations/` | Migrações SQL da base D1 (geradas pelo `pnpm db:generate`) |
| `public/_headers` | Cabeçalhos de segurança dos ficheiros estáticos (as páginas dinâmicas recebem-nos de `src/middleware.ts`) |
| `scripts/pg-to-d1.mjs` | Cópia única dos dados do Postgres do Netlify para a D1 |

## Limites do plano grátis

- **100 000 pedidos por dia.** Os ficheiros estáticos (imagens, CSS, páginas pré-geradas) não contam.
- **10 ms de CPU por pedido.** O tempo de espera pela base de dados ou pelo Resend não conta, só o processamento. Por isso as passwords usam HMAC e não scrypt, e o QR do email é uma tabela HTML e não uma imagem.
- **D1:** 5 GB, 5 milhões de linhas lidas e 100 000 escritas por dia. Chega bem para a waitlist.

Se um pedido passar dos 10 ms, a Cloudflare responde com o erro **1102**. Os casos conhecidos estão em [Cuidados](#cuidados).

## Desenvolvimento local

```bash
pnpm install
pnpm db:migrate:local   # cria a base local (.wrangler/state). Repetir depois de cada migração nova
pnpm dev                # http://localhost:4321, já no motor da Cloudflare (workerd)
```

- O `pnpm dev` lê o `.env`, e os valores do `.env` têm prioridade sobre os do `wrangler.jsonc`. Mantém `PUBLIC_SITE_URL=http://localhost:4321` no `.env`. Sem isso, os links dos emails apontam para o site real.
- **Emails:** se o `.env` tiver `RESEND_API_KEY`, os emails são **enviados de verdade**. Sem a chave, aparecem no terminal.
- A antiga pasta `.data` (PGlite) já não é usada e podes apagá-la. Para recomeçar a base local do zero: `rm -rf .wrangler/state && pnpm db:migrate:local`.
- Variáveis postas na linha de comando (`X=1 pnpm dev`) **não chegam** ao Worker. Põe-nas no `.env`.
- `pnpm preview` faz a build e corre-a com `wrangler dev` em http://localhost:8787.

### Mudar a base de dados

1. Altera `src/lib/db/schema.ts`.
2. `pnpm db:generate` cria a migração em `migrations/`.
3. `pnpm db:migrate:local` aplica-a localmente.
4. Em produção, aplica-a **antes** do código que precisa dela (ver [Publicar](#publicar)).

## Variáveis e segredos

**Segredos:** Cloudflare → Workers & Pages → `grandgallery-pt` → Settings → Variables and Secrets → Add, tipo **Secret**. Também se podem criar com `npx wrangler secret put NOME`.

| Nome | Obrigatório | Nota |
|---|---|---|
| `SESSION_SECRET` | sim | **O mesmo valor que está no Netlify.** Com outro valor, toda a gente perde a sessão e deixam de funcionar os links já enviados por email (cancelar subscrição, por exemplo) |
| `PASSWORD_PEPPER` | sim | Novo. Gera com `openssl rand -hex 32`. Se mudar, todas as passwords deixam de servir. Se a Fase 1 for publicada no Netlify antes da mudança, usa o **mesmo** valor nos dois |
| `RESEND_API_KEY` | sim | Sem ela, em produção nenhum email sai |
| `TURNSTILE_SECRET_KEY` | recomendado | Par da `PUBLIC_TURNSTILE_SITE_KEY` |
| `ADMIN_EMAIL` | não | Por omissão `info@grandgallery.pt` |
| `EMAIL_FROM` | não | Por omissão `Grand Gallery <info@grandgallery.pt>` |
| `CONTACT_TO` | não | Para onde vão as mensagens do formulário de contacto. Por omissão `info@grandgallery.pt` |
| `SHEETS_WEBHOOK_URL`, `SHEETS_SECRET` | não | Cópia para o Google Sheets ([scripts/google-sheets/README.md](../scripts/google-sheets/README.md)) |
| `INSTAGRAM_TOKEN` | não | Feed do Instagram ao vivo |

**Valores públicos:** vão no `wrangler.jsonc`, em `vars`. Ficam escritos nas páginas durante a build, por isso não podem ser segredos.

| Nome | Nota |
|---|---|
| `PUBLIC_SITE_URL` | `https://grandgallery.pt` (já preenchido) |
| `PUBLIC_TURNSTILE_SITE_KEY` | Chave do site do widget Turnstile |
| `PUBLIC_PLAUSIBLE_DOMAIN` | Opcional |
| `PUBLIC_GA_ID` | Opcional |

Sem `ADMIN_EMAIL`, `EMAIL_FROM` ou `CONTACT_TO`, o site usa os valores por omissão: não cries estes segredos vazios.

## Primeira configuração

1. **Conta Cloudflare** (plano Free) e `npx wrangler login` no teu computador.
2. **Base de dados**, com a localização na Europa Ocidental:
   ```bash
   npx wrangler d1 create grandgallery --location weur
   ```
   Copia o `database_id` que aparece para o `wrangler.jsonc` (substitui os zeros) e faz commit.
3. **Tabelas** na base de produção: `pnpm db:migrate:remote`.
4. **Ligar o GitHub:** Workers & Pages → Create → Import a repository → este repositório.
   - Production branch: `main`
   - Build command: `pnpm build`
   - Deploy command: `npx wrangler d1 migrations apply DB --remote && npx wrangler deploy`. Assim, as migrações novas são aplicadas antes do código. Se der erro de permissão, deixa só `npx wrangler deploy` e corre `pnpm db:migrate:remote` no teu computador antes de cada push que traga uma migração.
   - Build variables: `NODE_VERSION` = `24`
5. **Segredos:** cria os da tabela acima.
6. **Resend:** verifica o domínio `grandgallery.pt` (Resend → Domains). Ele mostra os registos DNS (SPF, DKIM, MX do subdomínio de envio) a criar no DNS da Cloudflare. Até lá, o Resend só envia para o dono da conta.
7. **Turnstile:** no widget do site, acrescenta `grandgallery.pt` (e o endereço `*.workers.dev`, para testar antes da mudança). Põe a chave do site no `wrangler.jsonc` e a chave secreta nos segredos.

O primeiro deploy fica num endereço `grandgallery-pt.<conta>.workers.dev`, com a base vazia. Os links dos emails já apontam para `grandgallery.pt`.

## Publicar

- Um push para `main` faz a build e publica. Pushes para outros ramos (por exemplo `dev`) criam só uma versão de pré-visualização com endereço próprio. Usam a **mesma base de dados** de produção.
- **Não publiques a partir do teu computador.** A build local junta o `.env` (`PUBLIC_SITE_URL=http://localhost:4321`, chaves de teste) às páginas. Na Cloudflare não há `.env`, por isso a build usa os valores do `wrangler.jsonc`.
- Para voltar atrás: Workers & Pages → `grandgallery-pt` → Deployments → escolhe uma versão anterior → Rollback. A base de dados não volta atrás.
- Logs: Workers & Pages → `grandgallery-pt` → Logs.

## Dia da mudança (Netlify → Cloudflare)

Escolhe uma hora calma: as inscrições feitas no Netlify entre a cópia e a mudança do domínio só passam na segunda cópia (passo 5).

1. **Domínio na Cloudflare** (pode ser feito dias antes): Add a site → `grandgallery.pt` → plano Free. A Cloudflare copia os registos DNS que encontrar. **Antes de mudar os nameservers, confirma que estão lá todos os registos de email** (MX, SPF/TXT, DKIM, DMARC) e os do Resend. Depois muda os nameservers no registo do domínio (.pt). Enquanto o domínio apontar para o Netlify, o site continua a funcionar.
2. **Copiar os dados:** o endereço da base do Netlify está no painel do Netlify (Netlify Database / Neon). Usa-o só neste comando, sem o guardar em ficheiros:
   ```bash
   DATABASE_URL='<endereço da base do Netlify>' pnpm db:import-from-postgres
   npx wrangler d1 execute DB --remote --file .wrangler/import/pg-export.sql
   ```
3. **Apontar o domínio para o Worker:** Workers & Pages → `grandgallery-pt` → Settings → Domains & Routes → Add → Custom domain → `grandgallery.pt` (e `www.grandgallery.pt`). Retira o domínio do site no Netlify.
4. **Confirmar:** `PUBLIC_SITE_URL` = `https://grandgallery.pt`, uma inscrição de teste até ao email de confirmação, login com uma password antiga, página de cliente (QR), página de promotor (imagem da Story) e admin.
5. **Segunda cópia**, para apanhar quem se inscreveu no Netlify entre o passo 2 e o 3: repete os dois comandos do passo 2. Só entram pessoas novas, e nada do que já mudou na Cloudflare é substituído.
6. Apaga `.wrangler/import/pg-export.sql`, porque tem dados pessoais.
7. **Netlify:** pára as builds (Site configuration → Build & deploy → Stop builds). Guarda a base do Netlify umas semanas, como cópia de segurança, antes de a apagar.

## Cuidados

- **Passwords antigas (scrypt):** o primeiro login de quem ainda tem a password antiga gasta cerca de 40 a 50 ms de CPU, acima dos 10 ms. Pode dar erro 1102 nessa tentativa. Quando o login passa, a password é regravada no formato novo e os seguintes são rápidos. Quem recebe o erro pode usar "Esqueceste a password?". Para reduzir os casos, publica a Fase 1 no Netlify antes da mudança: cada login no Netlify também regrava a password no formato novo.
- **Admin, período de 6 meses e exportação CSV:** o custo cresce com o número de inscrições. Em teste, com 1000 inscrições e 5000 visitas, ficaram perto ou acima de 10 ms. Se der erro 1102, usa períodos mais curtos ou a cópia no Google Sheets.
- **Pesquisa no admin:** maiúsculas e minúsculas são iguais, mas as letras acentuadas não ("Á" e "á" são diferentes).
- **Imagens nas páginas dinâmicas** não são otimizadas no momento (as das páginas estáticas são otimizadas na build).

## Comandos úteis

| Comando | O que faz |
|---|---|
| `pnpm db:migrate:local` / `pnpm db:migrate:remote` | Aplica as migrações à base local / de produção |
| `npx wrangler d1 execute DB --remote --command "SELECT count(*) FROM waitlist_entries"` | Consulta à base de produção |
| `npx wrangler d1 export DB --remote --output backup.sql` | Cópia de segurança da base de produção (tem dados pessoais) |
| `npx wrangler tail` | Logs do Worker em tempo real |
| `pnpm cf:types` | Atualiza os tipos depois de acrescentar um nome ao `.env.example` |
