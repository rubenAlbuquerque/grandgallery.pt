# Google Sheets — configuração

O site copia para uma folha do Google Sheets **todas as inscrições**, incluindo as que ainda não confirmaram o email (`status` = `pending`, que passa a `confirmed` quando a pessoa clica no link).

A folha é um **espelho da tabela `waitlist_entries`**: tem as mesmas colunas, com os mesmos nomes e pela mesma ordem (`id`, `email`, `email_raw`, `name`, …, `ref_code`, `client_code`, …). Os valores são os da base de dados: datas na hora de Lisboa, `true`/`false`, e JSON no `pending_update`. O `client_code` é o código do URL da página do cliente (`/cliente/<client_code>`); o `ref_code` é o do link e da página do promotor (`/w/<ref_code>`, `/promotor/<ref_code>`).

A cópia é feita:
- **em tempo real**, quando alguém carrega em "Entrar na lista", confirma o email ou se desinscreve;
- **de hora a hora**, com uma reescrita completa da folha (função agendada `netlify/functions/sheets-sync.mts`), que corrige qualquer envio que tenha falhado.

A base de dados continua a ser a fonte de verdade. **Editar a folha não muda o site**, e a reescrita horária apaga as alterações feitas nas colunas sincronizadas.

## 1. Criar a folha (uma vez)

1. Com a **conta Google da empresa**, cria uma folha nova, por exemplo "Grand Gallery — Waitlist".
2. **Extensões → Apps Script**. Apaga o conteúdo de `Code.gs`, cola o ficheiro [`Code.gs`](Code.gs) desta pasta e guarda.
3. Gera um segredo no terminal: `openssl rand -hex 32`.
4. No Apps Script, abre **Definições do projeto (⚙) → Propriedades do script → Adicionar propriedade**:
   - Propriedade: `SHEETS_SECRET`
   - Valor: o segredo do passo 3
5. **Implementar → Nova implementação → tipo: Aplicação Web**:
   - Executar como: **Eu**
   - Quem tem acesso: **Qualquer pessoa**
   - Autoriza as permissões que o Google pedir.
6. Copia o **URL da aplicação Web** (termina em `/exec`). Se o abrires no browser, deve mostrar `{"ok":true}`.

"Qualquer pessoa" só quer dizer que o URL aceita pedidos. Sem o segredo, o script rejeita-os.

## 2. Ligar o site

Na Netlify (**Site configuration → Environment variables**):

| Variável | Valor |
|---|---|
| `SHEETS_WEBHOOK_URL` | o URL `/exec` do passo 6 |
| `SHEETS_SECRET` | o mesmo segredo do passo 4 |

Faz um novo deploy (as variáveis só entram num deploy novo). Depois, em `/admin/waitlist`, carrega em **Sincronizar Google Sheets** para carregar os inscritos que já existem.

Em local podes pôr as mesmas variáveis no `.env`, de preferência a apontar para uma **folha de teste**. Sem elas, a sincronização fica desligada.

## Mudar o script

Depois de editares `Code.gs` no Apps Script: **Implementar → Gerir implementações → ✏️ → Versão: Nova versão → Implementar**. Assim o URL `/exec` mantém-se. Uma "Nova implementação" cria outro URL, que terias de atualizar na Netlify.

As colunas vêm da definição da tabela em `src/lib/db/schema.ts`. Se acrescentares ou removeres uma coluna (com uma migração), a folha acompanha: o cabeçalho atualiza-se sozinho no envio seguinte. Corre uma sincronização manual para realinhar as linhas.

## Problemas comuns

- **Mensagem "falhou" no admin / erros `[sheets]` nos logs da Netlify:**
  - `unauthorized`: o `SHEETS_SECRET` da Netlify não é igual ao das Propriedades do script.
  - Resposta em HTML: o URL está errado, ou a implementação não está com acesso "Qualquer pessoa".
  - Timeout: o Google demorou. A sincronização horária volta a tentar.
- **A folha não atualiza depois de mudar o script:** faltou publicar uma nova versão da implementação (ver acima).

## Privacidade

A folha tem nomes, emails e telefones:
- Partilha-a só com contas da empresa e nunca com "qualquer pessoa com o link".
- Para campanhas de marketing, filtra por `status = confirmed` e `marketing_opt_in = true`. Um email não confirmado pode ter sido escrito por outra pessoa: não lhe envies campanhas.
- Notas da equipa vão para **outra aba**, ligadas pelo `id` ou pelo email (`PROCV`/`XLOOKUP`).
