# Plano — Guardar a waitlist no Google Sheets

## Objetivo

Cada inscrição da waitlist aparece automaticamente numa folha do Google Sheets, e as mudanças de estado (confirmação, unsubscribe) atualizam a linha correspondente.

O Postgres continua a ser a **fonte de verdade**. O site depende dele para a deduplicação, a posição na lista, os referrals e os unsubscribes. O Sheets é uma **cópia sincronizada** para a equipa consultar e importar no CRM.

## Abordagem escolhida

**Um Google Apps Script publicado como Web App**, que recebe os dados do site por HTTPS e escreve na folha.

Porquê esta e não a API oficial do Google Sheets:
- Não precisa de projeto no Google Cloud, conta de serviço nem chaves JSON.
- O script vive dentro da própria folha, e qualquer pessoa da equipa o consegue ver e editar.
- Chega para o volume de uma waitlist (centenas ou milhares de linhas).

Se um dia o volume ou as exigências de segurança crescerem, a troca para a API oficial (conta de serviço) só muda o módulo `src/lib/sheets.ts`.

## Como funciona

```
Inscrição confirmada / unsubscribe
        │
        ▼
 src/lib/waitlist.ts ──► src/lib/sheets.ts ──POST──► Apps Script ──► Google Sheet
        │                (não bloqueia; se falhar,          (upsert pelo id)
        │                 só regista o erro)
        ▼
 Função agendada (de hora a hora) ──► envia tudo de novo ──► corrige o que falhou
```

1. **Em tempo real:** quando alguém confirma o email ou se desinscreve, o site envia essa linha para o Apps Script. O script procura a linha pelo `id`: se existir, atualiza-a; se não, acrescenta-a.
2. **Reconciliação:** uma função agendada na Netlify reenvia a lista completa de hora a hora e o script reescreve a folha. Se um envio em tempo real falhar (Google em baixo, timeout), fica corrigido na hora seguinte. Assim não é preciso mudar a base de dados nem criar uma fila de tentativas.
3. **Falhas não afetam o utilizador:** a escrita no Sheets acontece depois de guardar na base de dados, e um erro só fica no log. A inscrição nunca falha por causa do Sheets.

## Que dados vão para a folha

**Só inscrições confirmadas** (e as que depois se desinscreveram, com o estado atualizado). As `pending` ficam de fora: são emails ainda não verificados e podem ser falsos.

| Coluna | Origem |
|---|---|
| id | `id` (chave para o upsert; não apagar) |
| Data de inscrição | `created_at` |
| Data de confirmação | `confirmed_at` |
| Estado | `status` (confirmed / unsubscribed) |
| Nome | `name` |
| Email | `email_raw` |
| Telefone | `phone` |
| Idioma | `locale` |
| Consentimento marketing | `marketing_opt_in` |
| Quer ser promotor | `wants_promoter` |
| Nº de amigos confirmados | contagem de `referred_by` |
| Código de referral | `ref_code` |
| Capítulo | `favorite_chapter` |
| UTM source / medium / campaign / content | `utm_*` |
| Referrer | `referrer` |

**Não vão:** `ip_hash`, tokens, flags internas de fraude, versão do consentimento.

## Passos

### 1. Preparar a folha (manual, ~10 min)
1. Criar uma folha no Google Drive da Grand Gallery (conta da empresa, não pessoal), por exemplo "Grand Gallery — Waitlist".
2. **Extensões → Apps Script** e colar o script (fornecido na implementação). O script:
   - recebe `{ secret, action: "upsert" | "replaceAll", rows }`;
   - recusa o pedido se o `secret` não coincidir com o guardado em **Propriedades do script** (o Apps Script não lê cabeçalhos HTTP, por isso o segredo vai no corpo);
   - usa `LockService` para dois pedidos ao mesmo tempo não se atropelarem.
3. Guardar o segredo em **Definições do projeto → Propriedades do script** (`SHEETS_SECRET`), gerado com `openssl rand -hex 32`.
4. **Implementar → Nova implementação → Aplicação Web**, com "Executar como: eu" e "Quem tem acesso: qualquer pessoa". Copiar o URL `/exec`.
   - "Qualquer pessoa" só quer dizer que o URL aceita pedidos; sem o segredo, o script rejeita-os.

### 2. Código do site
1. **`.env.example`**: novas variáveis `SHEETS_WEBHOOK_URL` e `SHEETS_SECRET`. Sem elas, a integração fica desligada (o desenvolvimento local continua sem configuração).
2. **`src/lib/sheets.ts`** (novo):
   - `toSheetRow(entry, refs)`: converte uma inscrição numa linha com as colunas acima;
   - `pushEntry(id)`: lê a inscrição e envia `upsert`, com timeout de ~5 s;
   - `pushAll()`: lê todas as confirmadas/desinscritas e envia `replaceAll`.
3. **`src/lib/waitlist.ts`**: chamar `pushEntry` no fim de `confirm()` e de `unsubscribe()`, com `.catch()` a registar o erro (como já se faz com os emails).
4. **`netlify/functions/sheets-sync.mts`** (novo): função agendada (`schedule: "@hourly"`) que chama `pushAll()`.
5. **Admin (opcional)**: botão "Sincronizar com Sheets agora" que chama `pushAll()`, para não ter de esperar pela hora seguinte.

### 3. Testes
- Teste unitário de `toSheetRow` (colunas, datas, campos vazios).
- Local: apontar para uma folha de teste, inscrever, confirmar e desinscrever, e verificar a linha na folha.
- Simular o Sheets em baixo (URL errado) e confirmar que a inscrição continua a funcionar e que a função agendada recupera.

### 4. Produção
1. Definir `SHEETS_WEBHOOK_URL` e `SHEETS_SECRET` nas variáveis de ambiente da Netlify.
2. Fazer deploy e correr a sincronização manual uma vez para carregar os inscritos que já existem.
3. Partilhar a folha só com quem precisa (email e telefone são dados pessoais).

## RGPD e cuidados

- **Acesso:** a folha tem dados pessoais. Partilhar só com contas da empresa, nunca com "qualquer pessoa com o link".
- **Marketing:** quem importar a folha para o Brevo/CRM deve filtrar por `Estado = confirmed` e `Consentimento marketing = Sim`.
- **Editar a folha não muda o site:** a sincronização é num só sentido, e a reconciliação horária reescreve a folha. Notas da equipa devem ir para **outra aba**, ligadas pelo `id` ou pelo email (por exemplo com `PROCV`). Colunas extra na mesma aba desalinham quando a folha é reescrita.
- **Apagar dados:** se alguém pedir para ser apagado, apaga-se na base de dados e a reconciliação seguinte remove a linha da folha.
- **Política de privacidade:** acrescentar o Google (Workspace) como subcontratante, se ainda não estiver.

## Esforço estimado

- Folha + Apps Script: ~1 h
- Código do site + função agendada + testes: ~3–4 h
- Configurar a produção: ~30 min
