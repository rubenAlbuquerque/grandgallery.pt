# Coisas a fazer — Grand Gallery (waitlist e promotores)

Atualizado a 02/12/2026. Ordem = prioridade dentro de cada secção.

## 0. Antes do próximo deploy (obrigatório)

- [ ] **Correr `pnpm db:migrate` com o `DATABASE_URL` de produção _antes_ de publicar.** A migração `0003_promoter_instagram` só acrescenta a coluna `instagram`. Se o código novo for publicado sem ela, **todas as inscrições falham**.
- [ ] Criar o repositório Git e ligá-lo à Netlify (ver README, "Pôr em produção"). Confirmar que o `.env` não entra no commit (o `.gitignore` já o exclui).
- [ ] **Migração `0006_drop_legacy_zone_age` (apaga as colunas `zone` e `age_range`):** neste deploy, faz primeiro o deploy e **logo a seguir** o `pnpm db:migrate`, a uma hora com pouco tráfego (ver README, "Pôr em produção").
- [ ] Depois do deploy, carregar em **"Sincronizar Google Sheets"** em `/admin/waitlist`. A folha passa a ser um espelho da tabela `waitlist_entries` (mesmas colunas e nomes, incluindo `client_code` e `ref_code`): a sincronização reescreve o cabeçalho e realinha todas as linhas.
- [ ] Depois do deploy, fazer uma inscrição de teste no site real (EN e PT). Ver a linha aparecer no Google Sheet com `status = pending`, confirmar o email e ver mudar para `confirmed`.
- [ ] Testar o login no site real: botão **Log in** → `/login` com o email de admin (→ `/admin`), com um cliente (→ `/cliente/…`) e com um promotor (→ `/promotor/…`).
- [ ] Ver se ficaram linhas de teste com emails `@example.com` no Google Sheet ligado ao `.env` local e apagá-las (enviadas por engano num teste a 02/12).

## 1. Já feito, falta só publicar

- [x] Telemóvel obrigatório para todos, com seletor de indicativo (Portugal +351 por omissão, todos os países na lista).
- [x] Nome, email e telemóvel obrigatórios: o formulário não envia e marca o que falta.
- [x] "Quero ser promoter" como última caixa. Ao marcar, pede o Instagram (obrigatório) e mostra as condições por baixo do botão.
- [x] Instagram visível em `/admin/promoters` (com link), no CSV e no Google Sheet (última coluna).
- [x] Bilhete grátis para promotores aprovados quando 3 amigos compram pelo link (formulário, condições, FAQ, email de promotor e Termos).
- [x] Frase do desconto por cima do botão ("Entra na lista, confirma o teu email e ganha 10% de desconto no bilhete durante o acesso antecipado — antes de os bilhetes abrirem ao público.").
- [x] Google Sheet com **todas** as inscrições, logo ao carregar em "Entrar na lista", e com a coluna "Email confirmado" (Não → Sim ao confirmar).
- [x] Política de privacidade atualizada (telemóvel e Instagram) e versão de consentimento `2026-12-v3`.
- [x] Email de confirmação enviado **depois** de a inscrição ir para o Google Sheet. Se o email falhar, a inscrição já não dá erro (fica só no log da função).
- [x] Instagram do promotor: link "instagram.com/… ↗" para a pessoa confirmar o perfil e aviso "Este Instagram não existe" quando o nome é impossível. O Instagram não deixa verificar perfis a partir do servidor.
- [x] Frase do desconto em letra maior; o ecrã final mostra o email para onde foi enviado.
- [x] `/waitlist`: novo título ("Quem está na lista compra primeiro. E paga menos.") e contagem decrescente do acesso antecipado (3 dias, só para a lista, sem mostrar o preço). Abre a 20/12 às 20:00 (por agora). Data e dias em `site.earlyAccess` (`src/config/site.ts`). A contagem passa sozinha a "fecha em" e desaparece no fim, sem novo deploy.
- [ ] Confirmar a data e a hora reais do acesso antecipado e atualizar `site.earlyAccess.opensAt`.

## 2. Legal e confiança

- [ ] **Desmarcar por omissão a caixa "Envia-me novidades".** Pelo RGPD, uma caixa pré-marcada não conta como consentimento válido.
- [ ] Definir quanto tempo guardar inscrições que nunca confirmaram (por exemplo, apagar ao fim de 30 dias) e escrevê-lo na política de privacidade. Um email não confirmado pode ter sido escrito por outra pessoa: nunca lhe enviar campanhas.
- [ ] Preencher `{{RESPONSAVEL_NOME_NIF_MORADA}}` em `src/i18n/legal.ts`.
- [ ] Rever os textos legais com quem trata da parte jurídica (estão marcados como rascunho).

## 3. Conversão para a waitlist

- [ ] No ecrã final ("Vê o teu email"): botão "Abrir o Gmail" e opção "reenviar email".
- [ ] Email de lembrete, uma única vez, para quem não confirmou ao fim de 24 h.
- [ ] Os links de confirmação e de login gastam-se quando os filtros de segurança do email os abrem antes da pessoa (Outlook, emails de empresa). Trocar por uma página com botão "Confirmar".
- [ ] Medir no Plausible também as confirmações (hoje só há "viu o formulário" e "enviou").
- [ ] Substituir as fotos Pexels por fotos próprias e acrescentar o vídeo do hero (ver `MEDIA_TODO.md`).

## 4. Promotores

- [ ] **Deixar quem já está na lista tornar-se promoter.** Hoje, se alguém já inscrito marca "promoter" e envia outra vez, nada muda. Acrescentar um botão "Quero ser promoter" em `/me` e no email de boas-vindas.
- [ ] No email de boas-vindas de quem pediu para ser promoter: "o teu pedido está a ser analisado".
- [ ] Definir e publicar recompensas por patamares, por exemplo:
  - 3 amigos compram → bilhete grátis (já está);
  - 10 amigos → bilhete grátis + 1 para um amigo;
  - top 3 do ranking → mesa ou entrada VIP e destaque no Instagram.
- [ ] Decidir se o 1 € por amigo continua (é trabalhoso de pagar por MB WAY e tem pouco impacto) ou se passa a ser só por patamares.
- [ ] Aprovar os pedidos em menos de 24 h. Critérios a ver no Instagram: perfil real, público de Lisboa, aparenta ter 18 anos ou mais.
- [ ] Kit de promotor: imagem para Story (já existe em `/me`), vídeo teaser e 2–3 legendas prontas a copiar.
- [ ] Rever o limite de 8 inscrições por hora por IP e a regra "mesmo IP do promotor = sinalizado": nas redes móveis muita gente partilha o mesmo IP, o que pode bloquear ou penalizar amigos verdadeiros.

## 5. Campanhas

**Para entrarem na waitlist**
- [ ] Stories com contagem decrescente e sticker de link para `/waitlist`, com UTMs por publicação ("A sala só é revelada à lista").
- [ ] Anúncios em Reels/TikTok (9:16), Lisboa, 18–30 anos, com os 10% como gancho. Objetivo: inscrições confirmadas.
- [ ] "Primeira fase, primeiro preço, só para a lista."
- [ ] Parcerias com associações de estudantes e grupos Erasmus, cada uma com o seu link UTM.
- [ ] Mostrar o contador público quando passar dos 100 confirmados (automático).

**Para recrutar promotores**
- [ ] DMs diretas a micro-influenciadores de Lisboa (2 mil a 20 mil seguidores) que já publicam sobre saídas à noite.
- [ ] Publicação "Procuramos promoters" com o bilhete grátis como gancho e link para `/promoters`.
- [ ] Embaixadores em associações de estudantes e grupos Erasmus.
- [ ] Ranking público com prémios, atualizado todas as semanas nas Stories.

## 6. Técnico

- [ ] Verificação explícita da configuração em produção (base de dados, `SESSION_SECRET`, Resend, Turnstile). O README diz que existe, mas não existe: hoje, se faltar uma destas, as inscrições começam a falhar sem aviso.
- [ ] O link de "sair da lista" (GET) também é gasto pelos filtros de email: mostrar uma página de confirmação.
- [ ] Fases seguintes da spec (`PROMPT.md` §14): Sanity (Fase 2), Shotgun e pagamentos a promotores (Fase 3), galerias de fotos (Fase 4).
