# Prompt — Website + Waitlist Grand Gallery

> Cola este prompt num agente de código (Claude Code, Cursor, etc.) a partir de uma pasta vazia ou desta pasta `waitlist/`.
> Os valores entre `{{ }}` são placeholders a preencher (ver secção 15). Enquanto não existirem, o site tem de funcionar sem eles.

---

## 0. Papel e objetivo

És um engenheiro full-stack sénior e designer de produto com experiência em marcas de lifestyle/eventos premium. Vais construir, do zero e pronto para produção, o website da **Grand Gallery** — uma marca de eventos noturnos temáticos em Lisboa **que ainda não fez nenhum evento** e está a lançar-se agora. Por isso a **waitlist é o objetivo principal do site**.

Entregáveis:
1. Um **site one-page imersivo** (Home, Sobre, Experiência, FAQ, Contactos, Fotos), em que a navbar faz **transições cinematográficas entre secções** em vez de mudar de página.
2. Uma **waitlist com programa de promotores**: cada pessoa recebe um link pessoal e ganha **1 € por cada amigo que compre bilhete**.
3. Uma **área de fotos** onde os convidados descarregam as fotos da noite em que estiveram (vazia até ao primeiro capítulo).
4. Uma **área de admin privada** onde **só o dono** gere conteúdos, a waitlist, os pagamentos aos promotores e o upload e remoção de fotos.

O resultado tem de parecer uma marca de luxo noturna (editorial de moda + cinema), não um template de discoteca. A experiência do utilizador (motion, imagem, transições, microinterações) é prioridade, **sem sacrificar performance nem acessibilidade**.

Trabalha por fases (secção 14). No fim de cada fase: corre build, lint e testes, e mostra um resumo do que foi feito e do que falta. Antes de começar, lê esta especificação toda e lista-me as dúvidas que bloqueiam a Fase 1.

---

## 1. Contexto do negócio (usa isto para escrever todo o copy)

**Conceito.** A Grand Gallery transforma espaços icónicos de Lisboa, sem morada fixa, em experiências imersivas de edição única chamadas **capítulos** (*chapters*). Cada capítulo tem tema, submarca própria, dress code, DJ, photobooth e cenografia integral. Catálogo de capítulos: Halloween, Carnaval, Passagem de Ano, Festa Branca, Noite de Casino, Anos 20 / Great Gatsby, Baile de Máscaras Moderno, Baile Funk, Tropical Night, Festa Néon, Festa dos Memes, Festa da Espuma e Bolhas.

**Diferencial — ecossistema digital próprio.** O telemóvel de cada convidado é o comando das telas da sala:
- **Jogos coletivos ao vivo** nos ecrãs
- **Reações instantâneas** projetadas
- **Live Cam** — vídeos curtos moderados projetados na sala
- **DJ Live Jukebox** — pedidos musicais pagos com licitação de fila
- **Cartão Wallet** (Apple/Google) — fidelização no bar "Compra 5, Ganha 1"

**Missão.** Criamos eventos noturnos temáticos em Lisboa para pessoas que procuram uma grande ocasião anual, entregando-lhes uma experiência diferente e glamorosa, onde a energia das pessoas dá vida a lugares icónicos.

**Valores.**
1. Imersão — a noite inteira é construída antes de a porta abrir.
2. Status — estar numa Grand Gallery, vestido para o capítulo, faz parte do valor.
3. Escassez — cada capítulo acontece uma vez por ano.
4. Público protagonista — a tecnologia liga as pessoas na pista, nunca as isola no ecrã.
5. Marca própria — cada capítulo é uma submarca; a Grand Gallery assina a coleção.

**Público.** 22–34 anos, jovens profissionais e finalistas/mestrandos na Grande Lisboa (Lisboa, Oeiras, Cascais, Margem Sul). Vivem no Instagram, TikTok, Shotgun e WhatsApp. Pagam com MB WAY/Apple Pay. Cansados de discotecas onde todas as noites são iguais. Aceitam dress code, pagam pela curadoria e escassez, e querem ser protagonistas.
**Fora do público:** puristas do underground, quem procura a noite mais barata, VIP passivo, turistas de passagem. O copy não deve tentar agradar a estes.

**História.** Problema: a noite de Lisboa tornou-se previsível e passiva. Porquê agora: uma geração habituada a interatividade em tempo real e estética partilhável quer ocasiões raras que justifiquem arranjar-se. Solução: capítulos de edição única + ecossistema interativo que transforma o telemóvel, que distraía da festa, no comando coletivo da pista.

**Promessa de marca (jornada).** Anúncio editorial e escasso → receção temática + photobooth à entrada → música, ecrãs, jogos, Live Cam, Jukebox e Wallet durante a noite → no fecho, o convidado sai com as fotos, o progresso na Wallet e a certeza de que aquela edição não se repete.

**UVP.** Acaba com a monotonia e a passividade da noite convencional, para jovens adultos da Grande Lisboa, fundindo capítulos temáticos de edição única com uma camada tecnológica própria que põe a pista, as telas, a música e o bar nas mãos de cada convidado.

**Estado atual (não inventar o contrário):**
- Ainda não houve nenhum capítulo.
- Não há sala definida, data, parceiros, fotos, vídeos nem testemunhos.
- O dress code é definido por tema.
- Os bilhetes serão vendidos no **Shotgun**, mas o link ainda não existe.
- Os preços por fase podem ser mostrados no site quando existirem.
- Venda **apenas a particulares** (sem B2B).

### 1.1 Primeiro capítulo — "Assalto ao Carnaval" (foco da waitlist)

- **Nome da submarca:** *Assalto ao Carnaval* (manter o nome em português nas duas línguas). Subtítulo EN: "The Carnival Heist".
- **Data:** sábado, **30 de janeiro de 2027**, uma semana antes do Carnaval (o Carnaval de 2027 é a 9 de fevereiro).
- **Sala:** por revelar ("The room is revealed to guests").
- **Conceito:** inspirado nos tradicionais *assaltos de Carnaval* portugueses, em que grupos mascarados "assaltavam" a casa de amigos para a transformar numa festa. A Grand Gallery "assalta" uma sala icónica de Lisboa antes de toda a gente: o Carnaval começa aqui, uma semana mais cedo.
- **Dress code:** máscara obrigatória, com arlequim, plumas, brilho e metais. Sugestão EN: "Mask on. Glitter, feathers, harlequin. Come ready to take the house."
- **Preços por fase:** `{{PRECOS_FASES}}` (podem ser mostrados no site).
- **Identidade da submarca:**
  - `--accent` **`#E0218A`** (magenta), secundária `#6C2BD9` (violeta) e o `--gold` da marca
  - motivo gráfico de **losangos de arlequim** (pattern SVG subtil em fundos, divisores e loaders)
  - luz magenta/violeta com bokeh, inspirada nas fotos de referência
- **Contagem decrescente** para 30/01/2027 na Home e na waitlist.
- **Campanha da waitlist:** "Lista privada para o Assalto ao Carnaval. Acesso antecipado antes de qualquer pessoa." (EN: "Private list for Assalto ao Carnaval. Early access before anyone else.")

**Imagens da campanha** (já descarregadas em `images/assalto-carnaval/`; Pexels License, uso comercial gratuito; os créditos vão para `MEDIA_CREDITS.md`):

| Ficheiro | Uso | Fonte |
|---|---|---|
| `hero-harlequin-mask.jpg` | Hero da waitlist e do capítulo (máscara de arlequim, luz magenta/violeta) | https://www.pexels.com/photo/a-woman-wearing-masquerade-mask-9391352/ |
| `party-mask-drink.jpg` | Prova social / bloco de benefícios / imagem para Story | https://www.pexels.com/photo/a-woman-wearing-purple-and-gold-mask-9391374/ |
| `gold-mask-editorial.jpg` | Cena About / dress code (máscara dourada, tom editorial escuro) | https://www.pexels.com/photo/alluring-woman-in-carnival-mask-and-eyes-closed-4014053/ |

Confirma o nome do fotógrafo em cada página antes de publicar os créditos. Otimiza as imagens (AVIF/WebP, vários tamanhos) e remove o EXIF.

---

## 2. Idiomas, voz e vocabulário

**Idiomas:**
- **Inglês é o idioma por defeito.** Português (PT-PT, tratamento por "tu") está disponível através de um **botão de tradução EN | PT** sempre visível na navbar.
- A escolha fica guardada (cookie/localStorage) e reflete-se no URL (`/` = EN, `/pt/` = PT) para SEO e para partilha.
- Na primeira visita, se o browser estiver em `pt`, mostrar um toast discreto: "Ver em Português?". Não redirecionar automaticamente.
- A troca de idioma **não recarrega a página nem perde a secção atual**: faz crossfade do texto e mantém a posição de scroll.
- Todo o conteúdo do CMS, os emails e o microcopy existem nas duas línguas. Nada de português do Brasil.

**Voz:**
- **Soa:** grand, short, nocturnal. Anfitrião confiante, magnético e editorial. Frases curtas, diretas, cinematográficas. Fora da pista é sóbrio e seletivo; no microcopy pode ser atrevido e com humor inteligente, sem perder a classe.
- **Nunca:** desespero de venda ("LAST CALL!!!", descontos agressivos, excesso de "!"), linguagem de discoteca de rua ("mega party", "crazy night", "mega festa", "noite de loucura"), nem frieza elitista.

**Vocabulário:**

| Usar (EN / PT) | Em vez de |
|---|---|
| chapter / capítulo, show / espetáculo | party, festa, balada |
| room, stage / sala, palco | club, venue, discoteca, espaço |
| guests, protagonists / convidados, protagonistas | clients, customers, malta |
| step in, take the room / entrar em jogo, tomar conta da sala | watch, assistir |
| boldness, shine, energy / atrevimento, brilho, energia | crazy night, noite de loucura |
| early access, phase / acesso antecipado, fase | promo, cheap, promoção, barato |

Outras palavras a usar: set/cenário, screens/ecrãs, controller/comando, game/jogo, dress code, occasion/ocasião, role/papel, spotlight/holofotes.

**Mensagens-chave (EN / PT):**
1. The whole night is built before the door opens. / A noite inteira é construída antes de a porta abrir.
2. Every edition is a one-off chapter — once a year, never the same. / Cada edição é um capítulo irrepetível — uma vez por ano, nunca igual.
3. You don't come to watch. You run the floor, the screens and the rhythm. / Aqui não vens assistir: és protagonista da pista, dos ecrãs e do ritmo da noite.
4. The dress code isn't a rule; it's what puts you inside the set. / O dress code não é uma obrigação; é o que te coloca dentro do cenário.
5. Themes change. The curation and the glamour don't. / Mudam os temas, mas o nível de curadoria e glamour é sempre o mesmo.

**Taglines** (configuráveis no CMS, com A/B test na waitlist):
- "The room is the set. You are the show." / "A sala é o cenário. Tu és o espetáculo." (principal)
- "Dress to be the centre." / "Veste-te para ser o centro."
- "Where no one stays in the dark." / "Onde ninguém fica no escuro."
- "Your place is on the screen." / "O teu lugar é no ecrã."
- "Another theme. The same entrance." / "Outro tema. A mesma entrada."
- "One occasion. Never a routine." / "Uma ocasião. Nunca uma rotina."

**Exemplos de tom** (referência para emails e microcopy):
- Confirmação: "Seat confirmed. Pick an outfit that lives up to it — the floor, the music and the screens are in your hands."
- Convite: "We saved you the spotlight. Leave your manners at the door and step into the role."
- Dia seguinte: "What a show. The photos from the room are in. Rest — the next chapter isn't far."

⚠️ **Não usar** a frase "The dancefloor is our gallery and you are the masterpiece" — pertence a um concorrente.

---

## 3. Stack técnica

| Camada | Tecnologia |
|---|---|
| Framework | **Astro 5** (estático + endpoints server) + **TypeScript strict** |
| UI | **Tailwind CSS 4**; ilhas **React** só onde necessário (waitlist, galeria, admin) |
| Motion | **GSAP + ScrollTrigger**, **Lenis** (smooth scroll), **View Transitions API** |
| Hosting | **Netlify** com `@astrojs/netlify` (Functions; domínio próprio `{{DOMINIO}}`, já existente, apontado para a Netlify) |
| CMS | **Sanity** — Studio acessível só ao dono (conta única, sem outros membros) |
| Base de dados | **Netlify DB (Neon Postgres)** + **Drizzle ORM** com migrações versionadas |
| Ficheiros | **Cloudflare R2** (S3 API), uploads e downloads por URLs assinadas |
| Email | **Resend** + **React Email** |
| Anti-spam | **Cloudflare Turnstile** |
| Analytics | **Plausible** (sem cookies) + eventos personalizados |
| Validação | **Zod** em todos os inputs de servidor |
| Testes | **Vitest** + **Playwright** |
| Qualidade | ESLint, Prettier, `astro check`, Lighthouse CI |

Gestão de pacotes: **pnpm**. Node LTS. Segredos só em variáveis de ambiente (`.env.example` com nomes, nunca valores). Antes de instalar serviços pagos, perguntar.

---

## 4. Identidade visual e design system

**Logo:**
- Existe apenas `images/Grand Gallery (5).png` (2000×2000): wordmark "GRAND GALLERY" em serifa de alto contraste cor creme, com "LISBOA" em sans espaçada, sobre uma colagem de 4 colunas (abóbora de Halloween, máscara de Carnaval com penas, rosto sob luz vermelha, homem de branco com a Torre de Belém) e o skyline de Lisboa à noite com a Ponte 25 de Abril.
- **Não existe wordmark isolado:** recria-o como componente `<Wordmark />` em SVG/texto com a fonte display (abaixo), cor `--cream`, com variantes horizontal (navbar), empilhada (hero) e monograma "GG" (favicon/app icon). Deixa um TODO para substituir pelo ficheiro oficial.
- Usa o PNG como imagem OG por defeito e como base do hero (ver secção 10).

**Paleta (tokens CSS):**
- `--ink` `#0B0907` — fundo (noite)
- `--ink-2` `#16120E` — superfícies
- `--cream` `#F6E1B8` — wordmark, títulos, CTA
- `--gold` `#C9A45C` — linhas, detalhes, hover
- `--mist` `#BDB5A8` — texto secundário
- `--accent` — **variável por capítulo**; o default do site é o do capítulo ativo, Assalto ao Carnaval `#E0218A` (outros: Halloween `#FF6A13`, Festa Branca `#E8ECF5`, Néon `#39FF14`, Casino `#B3121F`, Anos 20 `#C9A45C`). Muda com o "Chapter Switcher" (secção 5.3).

**Tipografia:**
- Display: serifa de alto contraste próxima do logo — **Gloock** ou **DM Serif Display**
- Labels: **Bebas Neue** ou **Manrope** uppercase com tracking largo
- Texto corrido: **Inter**
- Self-host via `@fontsource`, com preload só da display

**Linguagem visual:**
- Dark-first, grão de filme subtil, vinhetas, luz dourada de Lisboa
- Cortes editoriais em colunas verticais (como no logo)
- Títulos gigantes com reveal por linha, muito espaço negativo

**Acessibilidade:**
- WCAG 2.2 AA, foco visível, navegação por teclado
- `alt` obrigatório em todas as imagens
- **`prefers-reduced-motion` desliga** parallax, smooth scroll e transições cinematográficas (passam a fade simples)

---

## 5. Arquitetura de navegação — one-page com transições

### 5.1 Estrutura
Uma só página composta por **"cenas"** (secções fullscreen ou quase):

```
#home  →  #about  →  #experience  →  #chapters  →  #waitlist  →  #faq  →  #contact  →  #photos
```

- Cada cena tem o seu próprio URL (`/#about` ou, de preferência, `/about` com o mesmo documento e `history.pushState`), para poder ser partilhada e indexada. Os botões back/forward do browser funcionam.
- **Exceções com URL próprio**, mas com a mesma shell e transição, para parecerem a mesma página:
  - `/photos/[event]` — galeria (abre como overlay fullscreen por cima da página)
  - `/w/[code]` — link de promotor
  - `/me` — painel do promotor
  - `/waitlist` — variante focada para anúncios pagos (só hero + formulário + FAQ curta)
  - `/privacy`, `/terms`
  - `/admin`

### 5.2 Navbar e transições
**Navbar** fixa, transparente sobre o hero e com fundo `--ink` + blur depois do scroll:
- Esquerda: `<Wordmark />`
- Centro (desktop): **Home · About · Experience · Chapters · FAQ · Contact · Photos**, com **scrollspy** (sublinhado dourado animado que desliza para o item ativo)
- Direita:
  - toggle **EN | PT**
  - CTA principal: enquanto `salesStatus = waitlist` (estado atual) é **"Join the list"**, que leva a `#waitlist`. Quando existir `{{SHOTGUN_URL}}` e `salesStatus = onSale`, passa automaticamente a **"Get tickets"**, que abre o Shotgun em nova aba com UTMs e o código do promotor, se existir.
- Mobile:
  - menu fullscreen com os itens em tipografia display grande e entrada em stagger
  - CTA fixo no fundo do ecrã (sticky bottom bar) em todas as cenas, exceto quando o formulário da waitlist está visível

**Transição entre cenas** (componente `<SceneTransition />`): ao clicar num item da navbar:
1. Uma **cortina** cobre o ecrã com wipe vertical na cor `--accent`, mostrando o nome da cena em tipografia display (ex.: "ABOUT — 02").
2. O scroll salta para a cena de destino por baixo da cortina.
3. A cortina abre e a cena faz o seu reveal.

Duração total ≈ 800 ms. O scroll normal da página continua livre e usa reveals suaves (sem scroll-jacking). Com `prefers-reduced-motion`, a cortina passa a crossfade de 200 ms.

### 5.3 Chapter Switcher (transição entre temas)
Na cena `#chapters` existe um seletor dos 12 capítulos (carrossel horizontal com swipe, setas e teclado). Ao mudar de capítulo:
- o `--accent` de **toda a página** transita suavemente (CSS custom properties + `@property`)
- a imagem de fundo faz crossfade/clip-path reveal
- o nome da submarca entra com split-text
- aparecem o dress code sugerido e o estado: "Coming soon" / "Next" / "Past"

O capítulo escolhido fica pré-selecionado no campo "Which chapter do you want to live?" da waitlist.

### 5.4 Footer
- Wordmark e tagline
- Links das cenas
- Redes sociais (só as que estiverem configuradas no CMS: `{{IG}}`, `{{TIKTOK}}`)
- Toggle EN | PT
- Links legais (secção 12)
- © Grand Gallery Lisboa

---

## 6. Conteúdo das cenas

### 6.1 Home `#home`
- Hero fullscreen construído a partir da colagem do logo (ver secção 10): as 4 colunas entram em sequência, o wordmark faz reveal letra a letra e o skyline de Lisboa tem parallax lento.
- Tagline: "The room is the set. You are the show."
- CTA primário **"Join the list"** e CTA secundário "Discover the chapters".
- Contador discreto de inscritos na waitlist: "{{n}} protagonists on the list". **Só aparece quando houver ≥ `{{MIN_COUNTER}}` (ex.: 100) inscritos**, para não mostrar números baixos.
- Indicador de scroll.

### 6.2 About `#about`
- Manifesto em tipografia gigante (mensagens 1–3), com reveal ao scroll
- **Mission**
- **Story** em 3 atos (The problem → Why now → What we built)
- **Values** — 5 cards com linha dourada
- **How it feels at the end** — citação grande

### 6.3 Experience `#experience` (antiga "Serviços"; só B2C)
- **The chapter** — o que inclui cada noite: cenografia integral, DJ, photobooth, dress code, receção temática.
- **You're the controller** — bloco scroll-driven (pinned) com mockup de telemóvel que muda de ecrã para cada funcionalidade: Live Games, Reactions, Live Cam, DJ Live Jukebox, Wallet card. Animações feitas em código (UI mock em HTML/CSS), porque não há vídeos.
- **The guest journey** — timeline: Announcement → Arrival → The night → The morning after.

### 6.4 Chapters `#chapters`
- Chapter Switcher (secção 5.3).
- Se existir um capítulo marcado como `isNext` no CMS, mostra um card "Next chapter" com:
  - nome, data e countdown (ou "Date to be revealed")
  - sala ("The room is revealed to guests" — a sala nunca é pública antes do tempo)
  - dress code
  - **tabela de fases e preços** (Early access / Phase 1 / Phase 2 / Sold out), vinda do CMS
  - CTA Shotgun ou waitlist, conforme `salesStatus`

### 6.5 Waitlist `#waitlist`
Ver secção 7.

### 6.6 FAQ `#faq`
- Acordeão acessível com pesquisa local e tabs por categoria:
  - Tickets & phases
  - Dress code
  - Age & ID
  - The room
  - Digital experience
  - **Promoter program**
  - Photos & privacy
- Schema.org `FAQPage`
- Gerar respostas plausíveis marcadas como `DRAFT` no CMS para eu validar

### 6.7 Contact `#contact`
- Formulário (nome, email, assunto: General / Press / Photos / Partnerships, mensagem) com Turnstile, guardado na DB e enviado por email (Resend) para `{{EMAIL_CONTACTO}}`. Links para Instagram e WhatsApp só se estiverem configurados.
- **Bloco "Partners"** dentro desta cena (não existe página nem cena própria de parceiros):
  - Enquanto não houver parceiros no CMS, mostra só "Partner with us — rooms, drinks and brands that want to be part of a chapter", com CTA que preenche o assunto "Partnerships" no formulário.
  - Quando houver parceiros, aparece por cima uma faixa de logos monocromáticos creme (cor no hover).

### 6.8 Photos `#photos`
- **Estado atual — vazio, sem nenhum capítulo:** cena editorial "The photos from the room land here the morning after. First chapter coming soon.", com CTA para a waitlist.
- Quando existirem galerias:
  - grelha de capítulos passados (capa, data, nº de fotos)
  - campo **"Enter your access code"**, que abre a galeria em overlay (ver secção 8)

---

## 7. Waitlist + programa de promotores

### 7.1 Formulário
- Campos: nome, email, telemóvel (opcional, recomendado para WhatsApp e MB WAY), zona (Lisboa / Oeiras / Cascais / Margem Sul / Other), faixa etária, capítulo que mais quer viver (escolha visual com miniaturas)
- Consentimento RGPD explícito (checkbox não pré-marcada) e checkbox separada e opcional de marketing
- Turnstile
- Capturar `ref`, UTMs, `referrer` e o idioma
- Submissão com estado otimista, micro-animação de sucesso e sem reload

### 7.2 Depois de submeter
- **Double opt-in:** email "Confirm your seat". Só quem confirma entra na lista e conta para os promotores.
- **Ecrã de confirmação (modal/overlay):**
  - posição na lista ("You're #312")
  - link pessoal `{{DOMINIO}}/w/{code}`
  - partilha: **WhatsApp** (prioritário), **Instagram Story** (imagem 1080×1920 gerada numa Function com Satori, com a posição, o wordmark e o código), copiar link, Telegram
- **Duas recompensas:**
  1. **Subir na lista** — cada amigo que confirma a inscrição faz o promotor subir `{{N_POSICOES}}` (ex.: 10) lugares. Quem está mais acima recebe o acesso antecipado primeiro.
  2. **1 € por amigo que compra bilhete** — conta **1 € por amigo comprador, por capítulo**: o mesmo amigo com 3 bilhetes conta 1 €; o mesmo amigo noutro capítulo conta outra vez.

### 7.3 Atribuição das vendas (Shotgun)
Os bilhetes são vendidos no Shotgun, por isso a venda tem de ser ligada ao promotor:
1. O link do promotor (`/w/{code}`) guarda o código num cookie (30 dias) e na inscrição do amigo (`referred_by`).
2. Todos os CTAs "Get tickets" e os emails de acesso antecipado enviados ao amigo levam o código do promotor para o Shotgun.
   - **Investiga a documentação do Shotgun para organizadores:** links de tracking, códigos promocionais por promotor, programa de embaixadores/afiliados, API ou webhooks de encomendas. Usa o melhor mecanismo disponível.
   - Se não houver API/webhook: **reconciliação por CSV**. O admin exporta as encomendas do Shotgun e importa-as em `/admin/promoters`. O sistema cruza o email do comprador com as inscrições (`referred_by`) e/ou o código promocional ou tracking.
3. **Regras:**
   - O comprador tem de ter um email diferente do promotor.
   - Quando um promotor compra o próprio bilhete, não conta.
   - Encomendas reembolsadas ou canceladas revertem o crédito.
   - Cada importação é idempotente (sem duplicados por `order_id`).

### 7.4 Painel do promotor `/me`
- Acesso por magic link enviado por email, sem password.
- Mostra:
  - posição na lista
  - amigos inscritos, confirmados e compradores
  - **saldo em €** (pendente / aprovado / pago)
  - histórico
  - link e botões de partilha
- **Pedido de pagamento:** a partir de `{{MIN_PAYOUT}}` € (ex.: 5 €), por MB WAY para o telemóvel indicado. O admin aprova e marca como pago manualmente.
- Página **Promoter program terms** (`/terms#promoters`) com as regras, os prazos de pagamento (ex.: 14 dias após o capítulo, para cobrir reembolsos) e as exclusões.

### 7.5 Emails (React Email, EN/PT conforme o idioma do inscrito)
1. Confirm your seat
2. You're in (posição + link pessoal)
3. You moved up (com limite: no máximo 1 por dia)
4. A friend bought a ticket — +1 € (saldo atual)
5. Behind the chapter (template para envio manual)
6. **Early access is open** — enviado por ordem de posição, em lotes configuráveis
7. Payout sent

Todos incluem unsubscribe.

### 7.6 Antifraude
- Turnstile e rate limit por IP/email
- Bloqueio de emails descartáveis
- Normalização de Gmail (pontos e `+`)
- Referral só conta depois da confirmação
- Flag de self-referral (mesmo IP hash ou dispositivo), para revisão manual pelo admin antes de aprovar pagamentos

### 7.7 Tracking (Plausible)
`waitlist_view`, `waitlist_submit`, `waitlist_confirm`, `referral_share` (por canal), `promoter_link_visit`, `tickets_click` (por localização), `lang_switch`, `chapter_switch`.

### 7.8 Modelo de dados (Drizzle)
- `waitlist_entries`: id, email (único, normalizado), name, phone, zone, age_range, favorite_chapter, locale, ref_code (único), referred_by, status (pending/confirmed/unsubscribed), confirmed_at, position_boost, utm_*, ip_hash, consent_at, consent_version, marketing_opt_in, created_at
- `chapters_sales` (capítulo, fase, preço — cache do CMS)
- `ticket_orders`: order_id (único), chapter, buyer_email, promo_code, status, imported_at, source (api/csv)
- `promoter_credits`: promoter_id, buyer_entry_id, chapter, amount_cents (100), status (pending/approved/reversed/paid), order_id
- `payouts`: promoter_id, amount_cents, method (mbway), phone, status, paid_at
- `contact_messages`
- `galleries`, `photos`, `gallery_access_logs`, `photo_removal_requests`
- `admin_sessions`, `magic_links`

---

## 8. Área de fotos

### 8.1 Para o convidado
1. Recebe um **código de acesso** por QR na noite (no photobooth e à saída) e por email no dia seguinte. O link direto `/photos/[event]?c=CODE` também funciona.
2. A validação acontece numa Function, que define um cookie assinado (httpOnly, 30 dias) por evento.
3. A galeria abre em **overlay fullscreen** com transição a partir do card do capítulo e tem:
   - grelha masonry com lazy-load e scroll infinito
   - lightbox com swipe, zoom e teclado
   - download individual em resolução completa
   - **"Download all"** em ZIP gerado no browser com `client-zip`
   - partilha via Web Share API
4. Cada foto tem **"Request removal"**: formulário curto; a foto fica oculta até o admin decidir.
5. Galerias com `noindex` e fora do sitemap. Sem reconhecimento facial.

### 8.2 Para o admin (só o dono)
- `/admin/photos`:
  - criar galeria (capítulo, data, código gerado automaticamente + QR em PNG/PDF para imprimir)
  - **upload drag & drop** de centenas de fotos diretamente do browser para o R2 com URLs assinadas: upload em paralelo, barra de progresso, retoma em caso de falha
  - o browser gera as versões web (400/1200/2400 px, WebP/AVIF) e **remove o EXIF/GPS** antes do upload; os originais seguem para `events/{slug}/original/`
  - escolher a capa, reordenar, ocultar
  - **apagar** (foto ou galeria inteira, com confirmação; apaga também no R2)
  - fila de pedidos de remoção
  - botão "Send 'your photos are here' email" para os inscritos/compradores daquele capítulo
- Alternativa CLI para uploads muito grandes: `pnpm photos:ingest --event slug --dir ./folder` (usa `sharp`).
- Os ficheiros nunca são servidos pela Netlify: só por URLs assinadas e de curta duração do R2.

---

## 9. Admin e segurança (só o dono)

- **Um único administrador:** `{{ADMIN_EMAIL}}`. Não há registo nem outros utilizadores com acesso de admin.
- Login em `/admin` por **magic link** enviado só para o `ADMIN_EMAIL`, com sessão em cookie assinado (httpOnly, Secure, SameSite=Strict) e expiração de 7 dias. Suporte opcional a passkey (WebAuthn) como segundo fator.
- Todas as rotas `/admin/*` e `/api/admin/*` verificam a sessão no servidor. Rate limit no pedido de magic link. Log de auditoria das ações destrutivas (apagar fotos, aprovar pagamentos).
- **Tabs do admin:**
  - **Overview** — KPIs: inscritos, confirmados, taxa de confirmação, por fonte/UTM/zona/capítulo, crescimento diário
  - **Waitlist** — tabela, filtros, export CSV, envio de "Early access" por lotes
  - **Promoters** — ranking, importação do CSV do Shotgun, aprovação de créditos, flags de fraude, pagamentos
  - **Photos** (secção 8.2)
  - **Messages** — mensagens do formulário de contacto
- **Conteúdos editoriais** (textos, capítulos, FAQ, parceiros, preços, `salesStatus`, links) editados no **Sanity Studio**, com o dono como único membro do projeto. O webhook de publish dispara o build hook da Netlify.

---

## 10. Media (não existem fotos nem vídeos)

- **Hero:** usa `Grand Gallery (5).png`, cortado em camadas: as 4 colunas, o skyline e o wordmark recriado em SVG por cima, com animação de entrada e parallax. Usa o crop sem o texto original, ou um gradiente por cima do texto, para não duplicar o wordmark.
- **Capítulos e cenas:** usa fotografia royalty-free (Unsplash/Pexels, com licença verificada e créditos guardados em `MEDIA_CREDITS.md`), escolhida para combinar com a estética do logo: noite, luz quente, close-ups editoriais, sem logótipos de terceiros. Aplica um grading consistente via CSS (grão, vinheta, tint no `--accent`).
- **Vídeo:**
  - Não há vídeos próprios. Usa motion feito em código (Ken Burns, parallax, split-text, mockups animados).
  - Opcionalmente, 1–2 loops royalty-free do Pexels.
  - A arquitetura fica pronta para vídeo: campo `heroVideo` no CMS, `<video muted playsinline loop>` com poster, pausa fora do viewport e desligado em modo de poupança de dados.
- **`MEDIA_TODO.md`:** lista de todos os assets a produzir no primeiro capítulo (proporção, duração, conteúdo), para substituir os placeholders.
- **Imagens:**
  - `astro:assets` / Sanity image pipeline, com AVIF/WebP, `srcset`, LQIP/blurhash
  - lazy-load exceto no hero, que leva `fetchpriority="high"`
- **Metas:** Lighthouse mobile ≥ 90 em Performance e 100 em Acessibilidade, Boas Práticas e SEO. LCP < 2.5 s em 4G. CLS < 0.05.

---

## 11. CMS (Sanity) — schemas

Todos os campos de texto são localizados EN/PT e todas as imagens têm `alt` obrigatório.

- `siteSettings`
  - taglines, `salesStatus` (`waitlist` | `onSale` | `soldOut`)
  - `shotgunUrl` (opcional), redes sociais (opcionais), email/WhatsApp
  - `minCounter`, `referralBoost`, `promoterRewardCents` (100), `minPayoutCents`
  - SEO, imagem OG
- `chapter`
  - nome da submarca, slug, tema, `accentColor`
  - data (opcional), sala (privada), `roomRevealDate`
  - dress code (texto + moodboard)
  - fases: nome, preço, quantidade, estado
  - `shotgunUrl`
  - hero (imagem/vídeo)
  - `isNext`, `isPast`, ordem
- `scene`
  - About e Experience, com blocos modulares: texto rico, imagem + texto, citação, valores, timeline, feature do ecossistema, CTA
- `ecosystemFeature`
- `faq` — pergunta, resposta, categoria, ordem, `draft`
- `partner` — vazio por agora: nome, logo, categoria, url
- `waitlistCampaign` — capítulo em destaque, título, benefícios, textos dos emails
- `legalPage`

---

## 12. SEO, partilha e legal

**SEO e partilha:**
- Meta tags por cena/idioma, OG/Twitter cards (OG dinâmica por capítulo e para a imagem de partilha do promotor)
- `sitemap.xml`, `robots.txt`, `hreflang` EN/PT
- Schema.org: `Organization`, `Event` (só quando houver data; com `offers` a apontar para o Shotgun), `FAQPage`

**Legal:**
- **Ainda não existe empresa.** Gera Privacy Policy, Terms (incluindo **Promoter program terms**) e Cookies em EN/PT com os dados do responsável como placeholders `{{RESPONSAVEL_NOME_NIF_MORADA}}`, e um aviso visível no admin enquanto estiverem por preencher.
- Livro de Reclamações: link preparado mas oculto até existir entidade.
- Idade mínima `{{IDADE_MINIMA}}` (ex.: 18), com confirmação no formulário da waitlist.
- Sem banner de cookies enquanto só houver cookies essenciais e Plausible.

---

## 13. Estrutura do projeto

```
/src
  /components   (ui/, scenes/, transitions/, waitlist/, promoter/, gallery/, admin/, motion/)
  /layouts
  /pages        (index, [lang]/, w/[code], me, photos/[event], waitlist, admin/*, api/*)
  /lib          (db/, auth.ts, r2.ts, resend.ts, sanity.ts, turnstile.ts, referral.ts, shotgun.ts, i18n.ts)
  /emails
  /styles       (tokens.css, global.css)
  /i18n         (en.json, pt.json)
/studio         (Sanity Studio)
/scripts        (photos-ingest.ts, seed.ts)
/drizzle
/tests
netlify.toml · .env.example · README.md · MEDIA_TODO.md · MEDIA_CREDITS.md
```

O `README.md` explica:
- setup local e deploy na Netlify com o domínio existente
- como editar conteúdos no Sanity
- como lançar a waitlist
- como importar vendas do Shotgun e pagar promotores
- como criar uma galeria, fazer upload e apagar fotos

**Variáveis de ambiente** (só nomes em `.env.example`):
`DATABASE_URL`, `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `RESEND_API_KEY`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `SESSION_SECRET`, `PUBLIC_SITE_URL`, `ADMIN_EMAIL`, `NETLIFY_BUILD_HOOK`.

---

## 14. Fases e critérios de aceitação

**Fase 1 — Fundação + Waitlist + Promotores (prioridade máxima)**
- Projeto, design tokens, `<Wordmark />`, navbar com transições e EN|PT, Home + `#waitlist` + `/waitlist`, deploy na Netlify com o domínio
- Formulário, double opt-in, posição, referral, imagem para Story, `/me`, emails 1–3
- Admin com login por magic link, tabs Overview e Waitlist, export CSV
- ✅ e2e: inscrição → confirmação → o amigo inscreve-se pelo link → o promotor sobe na lista → o CSV exporta
- ✅ Admin inacessível sem sessão

**Fase 2 — Site completo + CMS**
- Todas as cenas, Chapter Switcher, `<SceneTransition />`, Sanity com conteúdo seed escrito a partir das secções 1–2 (EN + PT), FAQ em draft, legal com placeholders
- ✅ Editar texto no Studio → publicar → site atualizado em < 2 min
- ✅ Lighthouse dentro das metas
- ✅ Trocar de idioma mantém a cena atual

**Fase 3 — Vendas e pagamentos aos promotores**
- Integração Shotgun (API ou CSV), créditos de 1 €, reversões, pagamentos por MB WAY, emails 4, 6 e 7
- ✅ Testes de idempotência da importação, self-referral e reembolsos

**Fase 4 — Fotos**
- Admin de galerias com upload, QR, ocultar/apagar, overlay de galeria, ZIP no browser, remoção a pedido, email "your photos are here"
- ✅ Galeria com 500 fotos fluida em mobile
- ✅ Original inacessível sem código
- ✅ Apagar remove do R2

**Backlog (não implementar sem confirmação):** cartão Apple/Google Wallet, A/B test de taglines, reconhecimento facial com consentimento.

---

## 15. Placeholders a preencher

| Placeholder | Estado |
|---|---|
| `{{SHOTGUN_URL}}` | Ainda não existe — o site funciona em modo waitlist |
| `{{IG}}`, `{{TIKTOK}}`, `{{WHATSAPP}}` | Ainda não existem — ocultar se vazios |
| `{{EMAIL_CONTACTO}}`, `{{ADMIN_EMAIL}}` | **info@grandgallery.pt** |
| `{{DOMINIO}}` | **grandgallery.pt** (emails transacionais enviados de `hello@grandgallery.pt` ou `info@grandgallery.pt`; configurar SPF/DKIM/DMARC no Resend) |
| Primeiro capítulo | **Assalto ao Carnaval — 30/01/2027** (secção 1.1); sala por revelar |
| `{{PRECOS_FASES}}` | A definir |
| `{{N_POSICOES}}`, `{{MIN_COUNTER}}`, `{{MIN_PAYOUT}}` | Sugestão: 10 / 100 / 5 € |
| `{{RESPONSAVEL_NOME_NIF_MORADA}}` | Ainda não existe entidade |
| `{{IDADE_MINIMA}}` | Sugestão: 18 |

---

## 16. Regras de trabalho

- Não inventar factos (datas, salas, preços, parceiros, números, testemunhos). Usar placeholders e estados vazios elegantes.
- Copy em EN (default) e PT-PT, no tom da secção 2; rever contra a tabela de vocabulário.
- Commits pequenos e descritivos por funcionalidade.
- Nunca colocar segredos no código nem em logs. Dados pessoais minimizados e IPs guardados só em hash.
- Antes de instalar dependências pesadas ou serviços pagos, perguntar.
- No fim de cada fase, entregar: o que foi feito, como testar, screenshots (desktop + mobile) e os próximos passos.
