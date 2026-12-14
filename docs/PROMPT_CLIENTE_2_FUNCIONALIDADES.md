# Prompt 2 de 2: funcionalidades da página do convidado + Analytics no admin

> Para colar num agente de código (Claude Code) aberto neste repositório, **depois** de o [prompt 1](PROMPT_CLIENTE_1_UI.md) estar feito.
> Antes de escrever código:
> 1. Lê este documento, o [README](../README.md), as secções 2 e 16 de [docs/PROMPT.md](PROMPT.md) e [docs/cloudflare.md](cloudflare.md).
> 2. Lê os componentes em `src/components/client/` e os tipos das props em `src/components/client/types.ts`.
> 3. Responde às perguntas da secção 9, com uma recomendação para cada uma.
> 4. Mostra-me um plano por fases e espera pela minha aprovação.

---

## 0. Ponto de partida e regras

- A interface das tabs Bilhete, Wallet, Live Cam, Jukebox e Feedback já existe, com estados vazios, controlos desativados e dados de exemplo em `?demo`. Agora ligas essa interface a dados reais, crias os ecrãs do staff (bar, moderador, projetor, DJ) e a tab **Analytics** do admin.
- **O aspeto das tabs não muda.** Passas dados reais pelas props que já existem. Se precisares de uma prop nova, junta-a a `types.ts` e explica porquê.
- Ainda não houve nenhum capítulo (o primeiro é a 30/01/2027). Cada funcionalidade só fica ativa na janela da noite do capítulo (início e fim em `site.ts`). Fora dessa janela, mostra o estado vazio que já existe.
- Stack: Cloudflare Workers + D1. O plano grátis (100 mil pedidos por dia, 10 ms de CPU) não aguenta uma noite com polling de centenas de telemóveis nem a assinatura de passes. **Antes de começar, confirma os limites atuais e diz-me se é preciso passar ao plano Workers Paid.** Antes de usar R2, Queues, Durable Objects, um serviço pago ou uma dependência pesada, pergunta.
- Copy em EN e PT-PT, com a voz da secção 2 do PROMPT.md. Chama-lhes "convidados" e mantém o teste de vocabulário a passar.
- Não inventes factos. Os valores que não estão decididos ficam em `src/config/site.ts`, com `TODO`.
- Credenciais só em secrets do Worker. Nunca no código, nos logs nem no `.env.example` com valores reais.

---

## 1. Base: dados, staff e porta

**Schema.** Tabelas novas em `src/lib/db/schema.ts` e uma migração nova em `migrations/` (`pnpm db:generate`), com as convenções do ficheiro (ids UUID, timestamps em ms, booleanos 0/1). Todas têm `chapter` e índices para as consultas do Analytics. Por exemplo: `checkins`, `wallet_cards`, `wallet_stamps`, `wallet_rewards`, `livecam_submissions`, `jukebox_requests`, `feedback`, `staff_sessions`. As tabelas novas **não** entram na Google Sheet (`sheets-core.ts` lê só `waitlist_entries`), salvo se eu disser o contrário.

**Perfis de staff.** O bar, o moderador e o DJ precisam de acesso sem serem admin.
- Propõe a forma mais simples que use o login por link que já existe (`src/lib/login.ts`). Por exemplo: o admin gera um link por noite e por perfil, válido 12 h, que só abre o painel desse perfil.
- Nenhum painel abre sem sessão. Os acessos ficam no `audit_log`.

**Porta.**
- Quando o admin abre a página de um convidado a partir do QR, a tab Bilhete mostra **Registar entrada** e, opcionalmente, **Registar saída**.
- Só há um check-in por convidado e por capítulo, com registo no `audit_log`.
- Liga a prop `checkedInAt`.

---

## 2. Feedback

- O formulário grava a resposta: emoji (1–5), tags, comentário opcional, o momento (`tab`, `reward` ou `exit`) e o capítulo. Só há uma resposta por convidado, por momento e por capítulo.
- Ativa a folha de feedback em dois momentos:
  - depois de um prémio desbloqueado na Wallet;
  - à saída (check-out na porta).
- Sem check-out, propõe uma alternativa fiável: email na manhã seguinte, ou atualização do cartão Wallet.
- Nunca mostra a folha de novo a quem já respondeu ou a fechou.
- Endpoint com rate limiting (`src/lib/rate-limit.ts`) e comentário limitado em tamanho.

---

## 3. Wallet: fidelização no bar ("Compra 5, Ganha 1")

**Primeiro: o cartão na página e a leitura no bar.**
- Uma página para o bar, pensada para telemóvel ou tablet, que lê com a câmara o QR do cartão ou do bilhete e soma um carimbo.
- Ao N-ésimo carimbo (`site.wallet.stampsPerReward`), mostra "Prémio desbloqueado" e permite marcar o prémio como entregue.
- Contra a fraude:
  - um carimbo por leitura;
  - um intervalo mínimo entre leituras do mesmo cartão (configurável);
  - registo no `audit_log`;
  - nada que o convidado consiga fazer sozinho.
- A leitura tem de ser rápida: o barman lê, vê "✓ 3/5" e passa ao seguinte.
- Diz-me se os carimbos valem só para um capítulo ou se acumulam entre capítulos (pergunta 7).

**Depois: Apple Wallet e Google Wallet**, por trás de uma interface em `src/lib/wallet/`, com uma implementação "desligada" enquanto não houver credenciais.
- **Apple:** um `.pkpass` assinado e o web service de atualização (registo do dispositivo, push via APNs, `changeMessage` para "Faltam só 2 bebidas").
  - Precisa da conta Apple Developer e de um certificado Pass Type ID.
  - Confirma se o Worker consegue falar HTTP/2 com o APNs. Se não conseguir, propõe uma alternativa.
- **Google:** uma Loyalty Class/Object, o JWT "Save to Google Wallet" e a atualização do objeto pela API.
- Os botões passam a usar os badges oficiais das duas marcas, segundo as regras de uso de cada uma.

---

## 4. Live Cam (convidado, moderador, projetor)

**Convidado.**
- Envio de foto ou vídeo de 5 s direto do browser para o armazenamento, com um URL assinado e sem passar o ficheiro pelo Worker. Limites de tamanho e de duração.
- Grava os dois consentimentos em separado: projeção e marketing.
- Mostra o estado de cada envio.

**Moderador.**
- Painel para tablet com a fila de envios: aprovar, recusar e marcar como impróprio. Tem atalhos de teclado e atualiza sozinho.

**Projetor.**
- Página em ecrã inteiro: "<primeiro nome>, és o próximo" → contagem de 5 s → foto ou vídeo → próximo da fila.
- Com a fila vazia, mostra um ecrã de marca.

**Decisões que me tens de propor:**
- Armazenamento: o R2 e o seu nível grátis.
- Formatos: os iPhones gravam em HEVC/.mov. O Worker não converte vídeo. Diz-me o que o browser do projetor reproduz e como tratar o que ele não reproduz.
- **Blur automático com o aviso "Estás atrevida":** com moderação humana, uma foto imprópria pode simplesmente ser recusada. Projetar uma foto imprópria desfocada é um risco para a marca e um risco legal (pessoas que aparecem sem consentir). Compara três opções e diz quanto custa cada uma:
  - (a) recusar e nunca projetar;
  - (b) deteção automática só para avisar o moderador;
  - (c) blur automático com o aviso, como está descrito.
- Copy: propõe a versão EN de "Estás atrevida" e uma versão neutra em género.
- Tempo real: começa com polling curto. Só usas Durable Objects/WebSockets se eu aprovar.
- RGPD: apagar a pessoa apaga os envios e os ficheiros. Só os envios com consentimento de marketing entram na galeria de media.

---

## 5. Jukebox (convidado e DJ)

**Convidado.**
- A pesquisa de músicas é feita no servidor, com cache, e o token nunca chega ao browser.
  - Em 2025 o Spotify restringiu o acesso à Web API para apps novas. Confirma se ainda o podemos usar e em que condições.
  - Compara com alternativas (por exemplo, a API do Deezer).
- O pedido tem a música, uma dedicatória opcional (curta e moderada antes de ir ao telão), o valor base e uma licitação opcional para subir na fila.
- Estados do pedido: pendente, aceite (cobrado), recusado (não cobrado) e tocado.
- Fila ordenada por valor e por hora, só com o primeiro nome.

**DJ (tablet).**
- Fila com aceitar, recusar e marcar como tocado.
- Total ganho na noite e comissão do DJ (`site.jukebox`).

**Pagamentos.** Ainda não escolhi o fornecedor. Não integres nenhum sem eu escolher.
1. Compara fornecedores com MB WAY, Apple Pay e Google Pay (por exemplo, Stripe, SIBS, easypay, ifthenpay). Para cada um, diz:
   - se tem pré-autorização com captura posterior em MB WAY;
   - quanto cobra por transação, para um pedido de 2 € e para um de 10 €.
2. Compara três modelos:
   - (a) valor cativo e captura quando o DJ aceita;
   - (b) cobrar logo e reembolsar se o DJ recusar;
   - (c) **saldo pré-carregado**: o convidado carrega um valor uma vez e cada pedido aceite desconta do saldo, sem comissão por pedido. No fim da noite, o saldo que sobra é devolvido ou fica para o capítulo seguinte (propõe uma regra).
3. Até eu escolher, usa um fornecedor simulado que só funciona em dev.
4. Webhooks idempotentes e com assinatura verificada. Testes para a captura, a anulação, o reembolso e os pedidos repetidos.

---

## 6. Admin: nova tab "Analytics"

- Em [src/layouts/Admin.astro](../src/layouts/Admin.astro):
  - junta `{ key: 'analytics', label: 'Analytics', href: \`${home}/analytics\` }` ao `nav`, a seguir a "Promotores";
  - junta `'analytics'` ao tipo de `active`.
- A página fica em `src/pages/[s]/admin/analytics.astro`, com o mesmo controlo de acesso das outras páginas de admin.
- É um painel central que cruza entradas, vendas no bar, adesão às promoções, músicas pedidas, contactos recolhidos (com consentimento RGPD) e a galeria de media.
- Filtro por capítulo e por hora da noite. Reutiliza os padrões de `src/lib/admin-stats.ts` e `src/lib/stats-time.ts`: consulta só o período mostrado e usa índices.

**Blocos:**
- **Entradas:** check-ins, curva por hora e taxa de comparência (confirmados na waitlist vs. entradas).
- **Bar:** carimbos, prémios desbloqueados e entregues, convidados com o cartão instalado e consumo per capita (carimbos ÷ entradas).
  - Diz no painel que só conta as bebidas carimbadas.
  - O valor exato só existe com uma integração ao sistema de caixa (POS) da sala. Deixa isso como próximo passo e não o finjas.
- **Promoções:** adesão ao desconto de acesso antecipado e bilhetes por promotor (`ticket_sales`).
- **Jukebox:** pedidos (aceites e recusados), receita líquida de comissões, comissão do DJ e top de músicas.
- **Live Cam:** envios (aprovados, recusados e projetados) e a galeria de media com consentimento de marketing.
- **Feedback:** média e distribuição dos emojis, tags mais citadas e comentários recentes.
  - Alertas durante a noite, por exemplo 3 avaliações negativas sobre o Bar em 15 minutos.
- **Contactos:** total com `marketingOptIn` e exportação CSV **só** dos contactos com consentimento, com a versão e a data do consentimento.

Com zero dados, cada bloco mostra um estado vazio, nunca números inventados. Antes de desenhar os gráficos, segue a skill `dataviz`.

---

## 7. Privacidade, segurança e qualidade

- RGPD:
  - consentimentos separados e registados (projeção, marketing com media, contactos);
  - remoção a pedido;
  - dados pessoais mínimos;
  - IPs só em hash;
  - nada de dados pessoais nos logs.
- Rate limiting em todos os endpoints novos de escrita. Turnstile onde houver envios sem sessão.
- Testes unitários (`vitest`) para:
  - as regras de carimbos e prémios;
  - o intervalo entre leituras;
  - a ordem da fila e do leilão;
  - os webhooks;
  - o acesso por perfil (convidado, bar, moderador, DJ, admin);
  - uma resposta de feedback por momento.
- `pnpm check` e `pnpm test` a passar no fim de cada fase.
- Servidor de teste: nunca pares o meu `pnpm dev` na porta 4321; usa outra porta. O meu `.env` tem uma `RESEND_API_KEY` real, por isso os servidores de teste correm isolados do `.env` (ver docs/cloudflare.md).
- **Não faças commit nem push sem eu pedir.**

---

## 8. Fases propostas

1. Base (schema, staff, porta), Feedback e Analytics com o que já existe.
2. Wallet: cartão na página e leitura no bar.
3. Live Cam com moderação e projetor.
4. Apple Wallet e Google Wallet.
5. Jukebox com pagamentos.

As fases 1 a 3 são as que fazem sentido ter prontas para 30/01/2027. As fases 4 e 5 dependem de contas, fornecedores e decisões que ainda não existem.

## 9. Perguntas a responder antes de começar

1. A ordem das fases da secção 8 faz sentido? O que mudavas?
2. Que modelo de acesso propões para o staff?
3. É preciso o plano Workers Paid para a noite? Faz as contas de pedidos e de CPU.
4. Que armazenamento e que formatos para a Live Cam, e que opção recomendas para o blur (secção 4)?
5. Que fornecedor e que modelo de pagamento para a Jukebox (secção 5), com as comissões?
6. Podemos usar o Spotify ou outra fonte para a pesquisa de músicas?
7. Os carimbos da Wallet valem por capítulo ou acumulam entre capítulos?
8. Tempo real: polling ou Durable Objects, para o moderador, o projetor e a fila do DJ?

No fim de cada fase entrega: o que foi feito, como testar localmente, screenshots (desktop e mobile) e o que falta.
