# Prompt 1 de 2: interface da página do convidado (só UI)

> Para colar num agente de código (Claude Code) aberto neste repositório.
> Antes de escrever código, lê este documento, o [README](../README.md), as secções 2 e 16 de [docs/PROMPT.md](PROMPT.md) e [docs/cloudflare.md](cloudflare.md). Depois mostra-me um plano curto e espera pela minha aprovação.
> O prompt 2 ([PROMPT_CLIENTE_2_FUNCIONALIDADES.md](PROMPT_CLIENTE_2_FUNCIONALIDADES.md)) liga esta interface aos dados. Não faças nada do prompt 2 aqui.

---

## 0. Objetivo e limites

A página privada do convidado (`/<código>/cliente/<client_code>` e `/pt/<código>/cliente/<client_code>`, em [src/views/ClientPage.astro](../src/views/ClientPage.astro)) passa a ter **tabs**, como a página do promotor ([src/components/PromoterNav.astro](../src/components/PromoterNav.astro)): Bilhete, Wallet, Live Cam, Jukebox e Feedback.

**Fazes só a interface:**
- Sem tabelas novas, sem migrações e sem alterações ao schema.
- Sem endpoints novos em `src/pages/api/`.
- Sem integrações externas (Apple/Google Wallet, Spotify, pagamentos, R2) e sem dependências novas.
- Sem tocar no admin.
- O comportamento atual da página não muda: o acesso (`src/lib/client-access.ts`), o QR, o login e as mensagens de `?welcome`, `?updated`, `?already` e `?newpass` continuam como estão.

**Contexto:**
- Ainda não houve nenhum capítulo. O primeiro é o Assalto ao Carnaval (30/01/2027). As funcionalidades da noite aparecem mas ficam **desativadas**, com um estado vazio elegante ("Disponível na noite do capítulo" / "Available on the night of the chapter").
- Todo o texto existe em EN e PT-PT (`src/i18n/en.ts`, `src/i18n/pt.ts`) e segue a voz e o vocabulário da secção 2 do PROMPT.md. No copy, chama-lhes **convidados**, nunca "clientes". O teste de vocabulário proibido tem de continuar a passar.
- Não inventes factos (preços, prémios, nomes, datas). Os valores que a interface precisa ficam em [src/config/site.ts](../src/config/site.ts), com um comentário `TODO` quando ainda não estão decididos.
- Usa os tokens e as classes que já existem (`display`, `label`, `text-gold`, `text-mist`, `bg-ink-2`, `border-line`, `bg-accent`, `harlequin`…). Mobile primeiro: a maioria dos convidados vai abrir isto no telemóvel, dentro da sala.

---

## 1. Estrutura

- Cada tab é um componente próprio em `src/components/client/`: `ClientNav.astro`, `TicketTab.astro`, `WalletTab.astro`, `LiveCamTab.astro`, `JukeboxTab.astro` e `FeedbackTab.astro`.
- **Cada componente recebe os dados por props** (por exemplo, `stamps`, `rewards`, `submissions`, `queue`, `enabled`). Hoje, `ClientPage.astro` passa valores vazios. O prompt 2 vai passar os dados reais sem mexer no aspeto. Define os tipos destas props num só ficheiro (`src/components/client/types.ts`).
- Os controlos interativos (formulários, botões) são HTML + um `<script>` pequeno, como no resto do site. Só usas React se uma tab precisar mesmo dele; nesse caso diz-me porquê.

---

## 2. Cabeçalho e tabs (`ClientNav`)

- Mesmo aspeto e comportamento do `PromoterNav`:
  - kicker;
  - título "Your seat, <primeiro nome>." / "O teu lugar, <primeiro nome>." (a chave `me.title` já existe);
  - código do convidado (`formatClientCode`);
  - "Log out".
- Se a lógica das tabs (hash no URL, `pushState`, `popstate`, `aria-selected`, `hidden`) puder ser partilhada com o `PromoterNav` sem o complicar, extrai-a para um script comum e usa-o nos dois. Senão, copia o padrão. O `PromoterNav` tem de continuar a funcionar igual.
- Tabs, por esta ordem:

  | Chave (hash) | EN | PT |
  |---|---|---|
  | `ticket` (sem hash) | Ticket | Bilhete |
  | `wallet` | Wallet | Wallet |
  | `livecam` | Live Cam | Live Cam |
  | `jukebox` | Jukebox | Jukebox |
  | `feedback` | Feedback | Feedback |

- A tab Bilhete abre por omissão. O hash mantém a tab ao recarregar e no botão "voltar" (`#livecam` abre a Live Cam).
- Em mobile, as tabs fazem scroll horizontal numa só linha e a tab ativa fica visível.
- O convidado que ainda não confirmou o email vê só o bloco "pendente" que já existe, sem tabs.
- O admin (`own === false`) vê as mesmas tabs sem "Log out", com todos os controlos desativados.

---

## 3. Tab Bilhete

- Move para aqui o bloco atual (selo "confirmado", texto, QR, código, dica, linha do desconto `site.earlyAccessDiscountPct`) sem mudar o que mostra.
- Reserva um espaço para o estado "Entrada registada às HH:MM" (prop `checkedInAt`, hoje sempre `null`, e por isso escondido).

## 4. Tab Wallet

- Um cartão com o aspeto de cartão de fidelização "Compra 5, Ganha 1" (o número vem de `site.wallet.stampsPerReward`, hoje 5):
  - os carimbos ilustrados (cheios e vazios);
  - "Faltam X para a próxima bebida", com singular e plural corretos;
  - os prémios ganhos e por levantar.
- Botões "Add to Apple Wallet" e "Add to Google Wallet" desativados, com "Disponível em breve". Ainda não uses os logótipos oficiais. Põe um comentário a dizer que o prompt 2 os troca pelos badges oficiais, que têm regras de uso.
- Uma lista curta do histórico de leituras (hora). Vazia: "Ainda sem carimbos. O primeiro é no bar, na noite do capítulo."

## 5. Tab Live Cam

- O formulário de envio:
  - botões "Tirar foto", "Gravar 5 s" e "Escolher da galeria" (`<input type="file" accept="image/*,video/*" capture>`);
  - a pré-visualização do ficheiro escolhido;
  - uma caixa obrigatória para o consentimento de projeção no telão;
  - uma caixa opcional, à parte, para o consentimento de uso em marketing;
  - o botão "Enviar".
- Com `enabled === false` (hoje sempre), o formulário aparece desativado e um aviso explica que abre na noite do capítulo.
- Uma lista "Os teus envios", com etiquetas para cada estado: pendente, aprovado, no telão, recusado. Hoje fica vazia.
- Uma nota curta sobre as regras: duração máxima de 5 s, o moderador aprova antes de projetar, e não envies pessoas que não querem aparecer.

## 6. Tab Jukebox

- Um campo de pesquisa ("Procura uma música") e uma lista de resultados (capa, título, artista, botão "Pedir"). Hoje está desativado e sem resultados.
- O ecrã do pedido (pode ser uma folha que abre por baixo):
  - a música escolhida;
  - uma dedicatória opcional para o telão, com limite de caracteres;
  - o valor base e um campo opcional para licitar e subir na fila (valores em `site.jukebox`, com `TODO`);
  - a nota "Só pagas se o DJ aceitar";
  - os ícones dos meios de pagamento como texto (MB WAY, Apple Pay, Google Pay), sem logótipos.
- A fila da noite: posição, música, primeiro nome e valor. Hoje está vazia.
- "Os teus pedidos", com etiquetas para cada estado: pendente, aceite, recusado, tocado.

## 7. Tab Feedback

- Cinco emojis (de 😞 a 🤩) com `aria-label` em texto, tags que se ligam e desligam (Música, Bar, Ambiente, em `site.feedback.tags`), um comentário opcional curto e o botão "Enviar".
- **Só visual:** ao enviar, mostra "Obrigado" na página e não grava nada (deixa um `TODO` para o prompt 2).
- Deixa pronto, mas sem ativar, um componente de folha (bottom sheet) com o mesmo formulário. O prompt 2 vai abri-lo quando houver um prémio desbloqueado ou à saída.

---

## 8. Ver os estados preenchidos

Para eu ver como ficam as tabs com dados (carimbos 3/5, um prémio por levantar, envios em cada estado, uma fila com 4 pedidos, check-in feito), cria dados de exemplo num só ficheiro (`src/components/client/demo.ts`). Só são usados quando `import.meta.env.DEV` é verdadeiro e o URL tem `?demo`. Em produção, `?demo` não faz nada.

---

## 9. Acessibilidade e qualidade

- Tabs com `role="tablist"`, `role="tab"` e `role="tabpanel"`, `aria-controls` e navegação por teclado (setas esquerda e direita).
- Controlos desativados com `disabled` e o motivo em texto visível, não só a cor.
- Contraste AA, alvos de toque com 44 px ou mais, e `prefers-reduced-motion` respeitado nas animações dos carimbos.
- `pnpm check` e `pnpm test` a passar. Se fizer sentido, junta um teste do i18n que confirma que as chaves novas existem nas duas línguas.
- Servidor de teste: nunca pares o meu `pnpm dev` na porta 4321; usa outra porta. O meu `.env` tem uma `RESEND_API_KEY` real, por isso o servidor de teste corre isolado do `.env` (ver docs/cloudflare.md).
- **Não faças commit nem push sem eu pedir.**

## 10. Entrega

- A lista dos ficheiros criados e alterados.
- Como ver localmente, incluindo o `?demo`.
- Screenshots de cada tab em mobile (390 px) e desktop, vazia e com `?demo`.
- As props de cada componente, que o prompt 2 vai usar.
