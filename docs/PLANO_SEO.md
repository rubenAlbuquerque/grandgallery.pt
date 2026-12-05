# Plano: ser encontrado (Google, Maps, ChatGPT) — Grand Gallery

Escrito a 03/12/2026. Ordem = prioridade. Cada tarefa diz **quem** a faz:
🧑‍💻 = código neste repositório · 👤 = contas, configurações e conteúdos (tu).
Estado: ✅ feito · ⏳ falta.

---

## Feito a 03/12/2026 (falta publicar)

Testes (29), `pnpm check` e `pnpm build` passam. Nada disto mexe no formulário nem na base de dados.

| O quê | Ficheiros |
|---|---|
| ✅ `robots.txt`: bots de pesquisa e de IA autorizados, `/api/` e `/w/` bloqueados, link para o sitemap | `public/robots.txt` |
| ✅ `sitemap.xml` com as versões EN/PT de cada página (10 URLs), gerado no build e sem dependências novas | `src/pages/sitemap.xml.ts` |
| ✅ `llms.txt`: resumo do negócio para modelos de IA | `src/pages/llms.txt.ts` (gerado) |
| ✅ Títulos e descrições com palavras-chave (EN/PT) e `<h1>` do hero completado com "Festas temáticas em Lisboa" (texto escondido, o aspeto não muda) | `src/i18n/en.ts`, `src/i18n/pt.ts`, `src/components/scenes/Hero.astro` |
| ✅ JSON-LD: `WebSite` novo (nome do site no Google), `Organization` com `sameAs`, descrição e área, `Event` com descrição a sério, imagem, idade e URL. O `Event` passa a estar também em `/waitlist` | `src/lib/seo.ts`, `src/views/Home.astro`, `src/views/WaitlistLanding.astro` |
| ✅ Google Analytics 4 com banner de cookies (Consent Mode v2 básico): **desligado até definires `PUBLIC_GA_ID`** | `src/components/ConsentBanner.astro`, `src/layouts/Base.astro`, `src/components/Footer.astro`, `astro.config.mjs`, `.env.example` |
| ✅ Eventos do site (`waitlist_view`, `waitlist_submit`, `cta_join`…) enviados também para o GA4 quando há consentimento | `src/scripts/site.ts`, `src/components/waitlist/WaitlistForm.tsx` |
| ✅ Política de Privacidade: com o GA ligado, passa a nomear o Google Analytics e a listar os cookies. Sem o GA, fica como estava | `src/i18n/legal.ts`, `src/views/Legal.astro` |
| ✅ Cabeçalho HSTS (só HTTPS) | `netlify.toml` |

O banner foi testado num browser:
- aparece na 1.ª visita e não carrega nada do Google antes da escolha;
- "Aceitar" carrega o GA e fica guardado;
- "Cookies", no rodapé, volta a abrir o banner;
- "Rejeitar" apaga os cookies `_ga` e desliga o GA.

**Para ligar o GA:** cria a propriedade (2.3, passo 1), põe `PUBLIC_GA_ID=G-…` nas variáveis de ambiente da Netlify e faz um novo deploy.

---

## Onde estamos hoje

| Já existe | Falta |
|---|---|
| `canonical` e `hreflang` EN/PT (`src/layouts/Base.astro`) | ~~`robots.txt`~~ ✅ |
| Open Graph e Twitter card (uma imagem para todo o site) | ~~`sitemap.xml`~~ ✅ |
| JSON-LD: `Organization`, `Event` (Assalto ao Carnaval), `FAQPage` (`src/views/Home.astro`) | Google Search Console e Bing Webmaster Tools |
| `noindex` em `/me`, `/admin` e `/unsubscribed` | Google Analytics 4 e banner de cookies (✅ código; falta o ID) |
| Plausible (sem cookies) | Google Business Profile |
| HTML gerado no servidor (Astro): o Google e os bots de IA leem o texto sem precisarem de correr JavaScript | Páginas próprias por festa (hoje o site é uma única página) |
| | Fotos com nomes `pexels-123456.webp` (o nome não ajuda o SEO) |
| | Livro de Reclamações, entidades RAL, política de cookies, dados da empresa |

**O maior problema de SEO é o site ter uma só página.** Uma página só aparece bem no Google para 2 ou 3 pesquisas. Para aparecer em "festa de carnaval Lisboa", "festa anos 20 Lisboa", "passagem de ano Lisboa 2027" e outras, cada tema precisa da sua própria página (ver Fase 3).

---

## Fase 1 — Base técnica (1–2 dias, 🧑‍💻)

### 1.1 `robots.txt` ✅
Em `public/robots.txt`. Deixa entrar todos os bots (incluindo OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, ClaudeBot, Google-Extended e Applebot-Extended), bloqueia só `/api/` e `/w/` e aponta para `https://grandgallery.pt/sitemap.xml`.

- **Não** bloquear `/me` nem `/admin` no robots: já têm `noindex`. Se o Google não puder entrar na página, nunca chega a ler esse `noindex`.
- `GPTBot` e `Google-Extended` servem para **treinar** modelos. O que mete o site nas **respostas** do ChatGPT é o `OAI-SearchBot`. Para um negócio que quer ser encontrado, a recomendação é deixar entrar todos.

### 1.2 `sitemap.xml` ✅
- Feito à mão em `src/pages/sitemap.xml.ts` (sem `@astrojs/sitemap`), porque o `/promoters` é gerado no servidor e o plugin não o veria. Inclui as versões EN e PT de `/`, `/waitlist/`, `/promoters/`, `/privacy/` e `/terms/`, com as alternativas de idioma. Deixa de fora `/me`, `/admin`, `/unsubscribed` e `/w/`.
- Os URLs terminam em `/`, como os `canonical` que o Astro gera (confirmado no build).
- ⏳ **Quando criares uma página pública nova**, acrescenta-a à lista `pages` desse ficheiro.

### 1.3 Títulos e descrições ✅
Antes, o título da página principal era `Grand Gallery — Lisboa`, que não dizia o que fazemos. Ficou assim:

| Página | Título (≤ 60 caracteres) | Descrição (≤ 155 caracteres) |
|---|---|---|
| `/pt/` | Grand Gallery · Festas temáticas em Lisboa | Festas temáticas de edição única em salas icónicas de Lisboa: Carnaval, Anos 20, Halloween, Passagem de Ano. Entra na lista. |
| `/` | Grand Gallery · Themed parties in Lisbon | One-night themed parties in iconic Lisbon venues: Carnival, Roaring 20s, Halloween, New Year's Eve. Join the list. |
| `/pt/waitlist` | Festa de Carnaval em Lisboa 2027 · Assalto ao Carnaval · Grand Gallery | (o texto que já existe está bom) |

(O EN de `/waitlist` ficou "Carnival Party in Lisbon 2027 · Carnival Heist · Grand Gallery".)

- ✅ O `<h1>` do hero é o logótipo. Foi-lhe acrescentado um texto escondido, " — Festas temáticas em Lisboa", que os motores de busca e os leitores de ecrã leem. O aspeto não muda.
- ⏳ 👤 Os textos visíveis da secção About devem dizer de forma explícita **o quê, onde, quando, para quem e quanto custa**. São estas frases que o Google e o ChatGPT citam. Este texto é teu: não o reescrevi.

### 1.4 Dados estruturados (JSON-LD) ✅ (falta a parte das vendas)
Tudo junto em `src/lib/seo.ts` e usado na página principal e em `/waitlist`.
- ✅ **`WebSite`** com `name: "Grand Gallery"` e `alternateName: "Grand Gallery Lisboa"`. É isto que faz o Google mostrar o nome do site nos resultados, e "Grand Gallery" sozinho confunde-se com galerias de arte.
- ✅ **`Organization`** com `sameAs` (as redes preenchidas em `site.social`, de forma automática), `description` e `areaServed`. O `logo` (`apple-touch-icon.png`) já tinha 512×512, por isso fica como está.
- ✅ **`Event`**: `description` com texto a sério, `image` (a foto do capítulo, 1200 px), `typicalAgeRange` 18+ e `url`. Está agora também em `/waitlist`, a página que deve aparecer para "festa de Carnaval Lisboa".
- ⏳ **`Event`, quando os bilhetes abrirem** (está marcado com um `TODO` em `src/lib/seo.ts`):
  - `offers` (preço, `availability`, `url` do Shotgun, `validFrom`);
  - `location` com a morada completa da sala. Sem morada, o Google pode não mostrar o evento na pesquisa de eventos. É o preço de manter a sala em segredo: revelá-la pelo menos no `Event` quando abrirem as vendas;
  - `endDate`, quando souberes a hora de fecho. Não inventei nenhuma.
- ⏳ 👤 Depois do deploy, validar em https://search.google.com/test/rich-results e em https://validator.schema.org.

### 1.5 Imagens ⏳ (à espera das tuas fotos)
- As fotos do site estão em `src/assets/photos/pexels-NNNN.webp`. O Astro mantém o nome do ficheiro e acrescenta um hash (`pexels-787961.CID5WYVq.webp`).
  - Ao trocar pelas tuas fotos (que já têm nomes otimizados), guarda-as em `src/assets/photos/` com esse nome, por exemplo `festa-carnaval-lisboa-mascara-arlequim.webp`, e muda as chaves em `src/config/site.ts`.
  - Regras para os nomes: minúsculas, hífens, sem acentos, 3 a 6 palavras, e sem repetir a mesma frase em todas as fotos.
- O **`alt` pesa mais do que o nome do ficheiro.** Os `alt` atuais descrevem bem a foto. Acrescenta contexto quando for natural: "Convidada com máscara de arlequim na festa de Carnaval da Grand Gallery em Lisboa".
- As fotos de stock (Pexels) não te trazem nada na pesquisa de imagens do Google, porque existem em milhares de outros sites. Só as tuas fotos contam (ver `MEDIA_TODO.md`).
- Imagem OG própria para cada página e cada festa (o projeto já tem `satori`, que serve para gerar estas imagens).

### 1.6 Desempenho (conta para o ranking)
- Objetivo do `PROMPT.md`: Lighthouse mobile ≥ 90 em Performance e 100 em SEO. LCP < 2,5 s, CLS < 0,05.
- ✅ O carrossel do hero já dava prioridade à 1.ª imagem (`fetchpriority="high"`) e carregava as outras em lazy.
- ⏳ 👤 Medir em https://pagespeed.web.dev depois do deploy. Se a Performance ficar abaixo de 90, o mais provável é ser o GSAP/Lenis.

---

## Fase 2 — Contas Google, Bing e Analytics (1 dia, 👤 + 🧑‍💻)

### 2.1 Google Search Console (indexar o site) 👤
1. Entra em https://search.google.com/search-console e escolhe **Propriedade de domínio** → `grandgallery.pt`. Este tipo cobre http/https, www e todos os subdomínios.
2. O Google dá-te um registo **TXT**. Acrescenta-o ao DNS do domínio (Netlify DNS, se o domínio aponta para lá, ou o painel do registo .pt) e carrega em **Verificar**. O DNS pode demorar até umas horas.
3. **Sitemaps** → submeter `https://grandgallery.pt/sitemap.xml`.
4. **Inspeção de URL** → colar `https://grandgallery.pt/`, `/pt/` e `/pt/waitlist` → **Pedir indexação**. Faz isto também sempre que publicares uma página nova.
5. Ao fim de 3 a 7 dias, ver em **Páginas** o que ficou de fora e porquê, e em **Melhorias** se o `Event` e o `FAQ` aparecem sem erros.
6. Em **Definições → Associações**, ligar ao GA4.

> Para ver rapidamente o que está indexado: pesquisa `site:grandgallery.pt` no Google.

### 2.2 Bing Webmaster Tools (é daqui que o ChatGPT vai buscar resultados) 👤
1. https://www.bing.com/webmasters → **Importar do Google Search Console** (um clique, sem nova verificação).
2. Submeter o sitemap.
3. ⏳ 🧑‍💻 Ativar o **IndexNow**: a cada deploy, avisar o Bing (e o Yandex) das páginas que mudaram. Na Netlify faz-se com um plugin ou com uma função `onSuccess`.

**Porque é importante:** a pesquisa do ChatGPT usa sobretudo o índice do Bing e o seu próprio bot (`OAI-SearchBot`). Um site que não está no Bing quase não aparece no ChatGPT.

### 2.3 Google Analytics 4 👤 + 🧑‍💻
**Atenção ao RGPD:** o GA4 usa cookies, por isso em Portugal precisa de **consentimento antes de carregar** (CNPD). O Plausible não usa cookies e por isso não precisa de banner.

Recomendação:
- **Manter o Plausible** como fonte principal (sem banner e com dados de toda a gente).
- **Acrescentar o GA4 com Consent Mode v2** se fores fazer anúncios Google, YouTube ou Performance Max, ou se quiseres os relatórios do Search Console dentro do GA.

Passos:
1. ⏳ 👤 https://analytics.google.com → criar a propriedade "Grand Gallery" → fluxo **Web** → `https://grandgallery.pt` → copiar o **ID de medição** (`G-XXXXXXX`). Não é um segredo: põe-no na Netlify como `PUBLIC_GA_ID` e faz um novo deploy.
2. ✅ 🧑‍💻 Banner de cookies EN/PT com "Aceitar" e "Rejeitar" iguais, sem caixas pré-marcadas, e o link "Cookies" no rodapé para mudar a escolha. A Política de Privacidade passa a incluir a secção de cookies do GA quando o GA está ligado. Uma página "Política de Cookies" separada não é necessária enquanto essa secção chegar; confirmar com quem rever os textos legais.
3. ✅ 🧑‍💻 Consent Mode **básico**: o `gtag.js` só é pedido depois de "Aceitar". Os sinais de publicidade ficam em `denied`.
4. Eventos:
   - ✅ Os eventos que o site já mandava para o Plausible vão também para o GA4: `waitlist_view`, `waitlist_submit`, `cta_join` e os outros `data-track`, que incluem os cliques de saída para o Shotgun.
   - ⏳ `waitlist_confirm` ainda não existe, nem no Plausible (está no `TODO.md` §3).
   - ⏳ 👤 No GA4, marcar `waitlist_submit` (e mais tarde `waitlist_confirm`) como **evento-chave**.
5. ⏳ 👤 Em GA4 → Admin → **Retenção de dados = 14 meses** (é o que diz a Política de Privacidade). Desligar "Google Signals", a não ser que faças remarketing.
6. 👤 Ligar o GA4 ao Search Console (2.1, passo 6).

Se mais tarde fizeres anúncios no Instagram e no TikTok: Meta Pixel e TikTok Pixel, também só depois do consentimento.

### 2.4 Google Business Profile (Maps e o painel do lado direito) 👤
**Antes de começar:**
- O `PROMPT.md` diz que **ainda não existe empresa**. Para verificar o perfil o Google pede, muitas vezes, um vídeo que prove que o negócio existe (marca, material, local). Convém ter a entidade criada (NIF e morada).
- Uma empresa de eventos sem espaço próprio entra como **"negócio de área de serviço"**: a morada fica escondida e defines a área (Lisboa e concelhos à volta).

Passos:
1. https://business.google.com → **Adicionar empresa**.
2. **Nome:** exatamente "Grand Gallery", como no logótipo e nas redes. **Não** acrescentes palavras-chave ("Grand Gallery Festas Lisboa"): é contra as regras do Google e dá suspensão.
3. **Categoria principal:** "Organizador de eventos" (*Event planner*). Secundárias, se existirem: "Serviço de entretenimento" / "Promotor de eventos".
4. Área de serviço: Lisboa, Oeiras, Cascais, Almada, Amadora, Loures, Sintra.
5. Site com UTM: `https://grandgallery.pt/pt/?utm_source=google&utm_medium=organic&utm_campaign=gbp`. Assim o tráfego do perfil aparece separado no Plausible e no GA.
6. Descrição (750 caracteres) com as palavras-chave escritas de forma natural: festas temáticas, Lisboa, Carnaval, Anos 20, Halloween, Passagem de Ano, dress code.
7. Fotos: logótipo, capa e pelo menos 10 fotos **tuas** (não de stock), e depois fotos novas a cada festa.
8. **Publicações → Evento** para cada festa (data, foto, botão "Comprar bilhetes").
9. Perguntas e Respostas: as do FAQ do site.
10. Copiar o **link curto para pedir avaliações** (Perfil → "Pedir avaliações") para usar em 4.1.
11. 🧑‍💻 Pôr o URL do perfil no `sameAs` da `Organization`.

Fazer o mesmo, em menos tempo, no **Bing Places** (importa do Google) e no **Apple Business Connect** (Mapas do iPhone).

---

## Fase 3 — Conteúdo e palavras-chave (2–4 semanas, 🧑‍💻 + 👤)

### 3.1 Palavras-chave
Estas são **candidatas**. Confirma o volume antes de decidires: Google Keyword Planner (grátis com uma conta Google Ads, sem gastar nada), Google Trends (comparar "festa carnaval lisboa" com "baile de máscaras lisboa"), as sugestões que aparecem ao escrever no Google e as caixas "Outras perguntas". Depois de 1 a 2 meses, o Search Console mostra as pesquisas reais.

| Intenção | PT | EN (turistas, Erasmus, expats) |
|---|---|---|
| Marca | grand gallery lisboa | grand gallery lisbon |
| Geral | festas temáticas lisboa, festas em lisboa este fim de semana, eventos lisboa noite | themed parties lisbon, things to do in lisbon at night, lisbon nightlife events |
| Carnaval | festa de carnaval lisboa 2027, festa de máscaras lisboa, carnaval lisboa adultos | carnival party lisbon 2027, masquerade party lisbon |
| Outros temas | festa anos 20 lisboa, festa halloween lisboa 2027, passagem de ano lisboa 2027, festa da espuma lisboa, festa branca lisboa, baile funk lisboa, festa casino lisboa | roaring 20s party lisbon, halloween party lisbon, new year's eve lisbon party, foam party lisbon |
| Público | festas universitárias lisboa, festas erasmus lisboa | erasmus parties lisbon, student parties lisbon |
| Dúvidas (artigos de guia) | o que vestir numa festa anos 20, ideias fantasia carnaval, dress code black tie | what to wear to a 1920s party |

Regra: **uma palavra-chave principal por página**. Duas páginas a disputar a mesma pesquisa prejudicam-se uma à outra.

### 3.2 Uma página por festa 🧑‍💻 (o que mais vai mudar os resultados)
- `/pt/festas/assalto-ao-carnaval` · `/parties/carnival-heist`, e uma para cada capítulo de `site.ts`.
- Cada página leva: `<h1>` com a palavra-chave, data, sala (quando for revelada), dress code, preços e fases, fotos, FAQ próprio, `Event` + `FAQPage` + `BreadcrumbList`, imagem OG própria e botão para a waitlist ou para o Shotgun.
- Os capítulos com estado "soon" ficam com uma página "em breve" e um formulário "avisa-me". Assim começam a ganhar antiguidade no Google antes de terem data.
- Página de listagem `/pt/festas` com todas as festas.
- **As páginas de festas passadas não se apagam.** Passam a mostrar a galeria de fotos (Fase 4 do `PROMPT.md`), com `eventStatus` passado. Acumulam links e pesquisas de um ano para o outro ("festa carnaval lisboa 2028").
- A página principal continua a ser a one-page, mas cada capítulo passa a ter um link para a sua página.

### 3.3 Páginas de apoio
- **Sobre / About:** quem somos, desde quando, que tipo de salas, contacto. O Google e os modelos de IA dão peso a quem mostra que é um negócio real (E-E-A-T).
- **Contactos:** email, Instagram e WhatsApp (se tiverem), e a área de serviço.
- **Guias (blog), 1 a 2 por mês**, para trazer pesquisas da fase em que as pessoas ainda estão a pensar no que fazer:
  - "Onde festejar o Carnaval em Lisboa em 2027"
  - "O que vestir numa festa dos anos 20 (homem e mulher)"
  - "Passagem de ano em Lisboa 2027: guia"
  - "10 ideias de fantasia de Carnaval para adultos"
  
  Cada guia leva link para a página da festa correspondente.

### 3.4 Ser encontrado no ChatGPT, Perplexity, Gemini e Claude
Os modelos de IA recomendam o que encontram, repetido e coerente, em **várias fontes**. Não há um truque técnico que resolva isto sozinho.
1. ✅ Bots de IA autorizados no `robots.txt` (1.1) e site no Bing (2.2).
2. 🧑‍💻 Texto em HTML (não em imagens nem dentro de animações) com respostas diretas: "A Grand Gallery organiza festas temáticas em Lisboa para maiores de 18 anos…". Um FAQ com perguntas reais.
3. ✅ 🧑‍💻 `llms.txt`, gerado em cada build por `src/pages/llms.txt.ts` a partir de `site.ts` e dos textos EN/PT: descrição da marca, experiência digital, capítulos, próxima festa, FAQ e links. Só factos que já estão no site; não precisa de ser atualizado à mão.
4. 👤 **Os mesmos dados em todo o lado** (nome, descrição curta, cidade, site): Instagram, TikTok, Shotgun, Google Business Profile, Facebook, agendas.
5. 👤 **Ser mencionado por outros sites** (é o que mais conta): agendas e guias que os modelos citam, como Time Out Lisboa, NiT, Lisboa Secreta, a Agenda Cultural de Lisboa, os guias de "what to do in Lisbon", a ESN Lisboa (Erasmus) e o Reddit (r/lisboa, r/lisbon). Detalhes em 4.2.
6. 👤 Uma vez por mês, perguntar ao ChatGPT, ao Perplexity e ao Gemini "festas temáticas em Lisboa" e "festa de carnaval Lisboa 2027", e anotar se aparecem e que fontes citam. Essas fontes são as próximas a contactar.

---

## Fase 4 — Avaliações e autoridade (contínuo, 👤 + 🧑‍💻)

### 4.1 Avaliações
**O que ajuda mesmo:** as avaliações no **Google Business Profile**. São elas que pesam no Maps e no painel do lado direito, e o ChatGPT e o Gemini também as leem.

**O que as avaliações no site fazem e o que não fazem:**
- Aumentam a confiança e a conversão de quem já está no site. Vale a pena tê-las.
- **Não dão estrelas no Google.** Desde 2019, o Google não mostra estrelas para avaliações de uma empresa sobre si própria (`Organization`/`LocalBusiness` com `AggregateRating` no próprio site). Não vale a pena acrescentar esse schema.

Como juntar avaliações:
1. Email automático no dia a seguir à festa, só para quem comprou, com o link curto do GBP (2.4, passo 10). 🧑‍💻 dá para fazer com o Resend.
2. Um QR code à saída e nas mesas que leva ao mesmo link.
3. Responder a **todas** as avaliações, às boas e às más, em 48 horas.
4. **Não** oferecer descontos nem prémios em troca de avaliações e não pedir só "5 estrelas". É proibido pelas regras do Google e o perfil pode ser suspenso.

No site:
- 🧑‍💻 Secção "O que dizem" com avaliações **reais** (do GBP ou do Shotgun), com nome abreviado e autorização de quem escreveu. Pode ser estática (atualizada à mão a cada festa) ou vir da Google Places API. Os widgets externos (Elfsight, Trustindex) pesam no carregamento da página e, em geral, usam cookies.
- **Obrigação legal (diretiva Omnibus, DL 109-G/2021):** se mostrares avaliações, tens de dizer **se e como verificas** que vêm de clientes reais, por exemplo: "Avaliações do Google, não verificadas por nós" ou "Só de quem comprou bilhete".
- Nunca inventar avaliações nem testemunhos.

### 4.2 Links e menções
- Pôr as festas nas agendas: **Shotgun** (já usas), Facebook Events, Xceed, Fever, Eventbrite (ao menos a página do evento), a Agenda Cultural de Lisboa, Time Out "o que fazer este fim de semana", o Visit Lisboa e a ESN Lisboa. O Google vai buscar eventos a estes sites para o bloco de "Eventos".
- Comunicado de imprensa curto para cada festa nova (NiT, Time Out, Lisboa Secreta, Observador Lifestyle).
- Parcerias com associações de estudantes e grupos Erasmus (já estão no `TODO.md`), com link para o site.
- Os promotores e influenciadores levam o link no perfil.

---

## Fase 5 — Legal (obrigatório em Portugal, 👤 + 🧑‍💻)

> Isto não é aconselhamento jurídico: confirmar tudo com quem trata da parte legal (já está no `TODO.md` §2).

- [ ] **Identificação da empresa** no rodapé e nos Termos: nome/firma, NIF, morada, email (`{{RESPONSAVEL_NOME_NIF_MORADA}}` em `src/i18n/legal.ts`). É obrigatória para quem vende online (DL 7/2004).
- [ ] **Livro de Reclamações Eletrónico:** registar a entidade em https://www.livroreclamacoes.pt e pôr o link (ou o logótipo) bem visível no site. O `PROMPT.md` já prevê o link, oculto até existir empresa.
- [ ] **Resolução alternativa de litígios (Lei 144/2015):** indicar no site e nos Termos a entidade RAL (por exemplo, o CNIACC ou o Centro de Arbitragem de Conflitos de Consumo de Lisboa) e o link para o portal.
- [ ] **Política de Privacidade:** já existe. Acrescentar o GA4 e os píxeis, se entrarem, e o prazo de conservação das inscrições não confirmadas (`TODO.md`).
- [ ] **Política de Cookies e banner**, se entrar o GA4 ou outros píxeis (2.3).
- [ ] **Termos e Condições** da festa: idade mínima de 18 anos (álcool), direito de admissão, dress code, reembolsos (ou link para os do Shotgun), consentimento para fotos e vídeos durante o evento.
- [ ] **Créditos das fotos** (`MEDIA_CREDITS.md`) até as fotos Pexels serem substituídas.
- [ ] As páginas legais devem estar indexáveis (hoje estão) e ligadas no rodapé.

---

## Fase 6 — Outras coisas importantes para um site de negócio

**Confiança e conversão**
- [ ] Botão de WhatsApp ou link `wa.me` para dúvidas rápidas (o público tem 18–30 anos).
- [ ] Email de domínio com SPF, DKIM e DMARC (já previsto para o Resend). Testar em https://www.mail-tester.com.
- [ ] UTMs em **todos** os links das redes, dos anúncios e do GBP, para saber de onde vem cada inscrição.
- [ ] Página 404 útil (já existe), com links para a waitlist e para as festas.

**Técnico e segurança**
- [ ] Redirecionar `www.grandgallery.pt` → `grandgallery.pt` (Netlify → Domain management: domínio principal + alias).
- [x] `Strict-Transport-Security` (HSTS) no `netlify.toml`, durante 1 ano e sem `includeSubDomains`, para não afetar subdomínios que talvez ainda não tenham HTTPS.
- [ ] `Content-Security-Policy`: fica para depois. Tem de autorizar o Turnstile, o Plausible, o GA e os scripts inline, e uma regra errada parte o formulário. Fazer com testes.
- [ ] Monitorizar se o site está em baixo (UptimeRobot ou Better Stack, grátis) a `/` e a `/api/waitlist/count`, com alerta por email.
- [ ] Backups da base de dados (Neon: confirmar a janela de point-in-time restore).
- [ ] A verificação da configuração em produção que falta (`TODO.md` §6).
- [ ] Acessibilidade: contraste, foco visível, `prefers-reduced-motion` nas animações GSAP. O Google não penaliza diretamente, mas contam para o Lighthouse e para a lei europeia de acessibilidade, que se aplica a e-commerce desde 06/2025.

**Medir (todos os meses)**
- [ ] Search Console: cliques, impressões, posição média e as pesquisas novas que aparecem (são boas ideias para guias).
- [ ] Plausible/GA4: inscrições confirmadas por origem (UTM).
- [ ] GBP: visualizações, cliques no site, avaliações novas.
- [ ] Perguntar aos modelos de IA (3.4, ponto 6).
- [ ] PageSpeed depois de cada deploy grande.

---

## Ordem sugerida

| Semana | O quê |
|---|---|
| 1 | ✅ 🧑‍💻 1.1–1.4 (robots, sitemap, títulos, schema) + GA4/banner · 👤 **deploy**, depois 2.1 Search Console + 2.2 Bing + ID do GA4 |
| 1–2 | 👤 2.4 Google Business Profile (se a empresa já existir) · 🧑‍💻 IndexNow |
| 2–4 | 🧑‍💻 3.2 páginas por festa (começar pelo Assalto ao Carnaval) + Sobre · 👤 agendas e imprensa (4.2) |
| A seguir | 1–2 guias por mês, avaliações depois de cada festa, revisão mensal |
| Antes da 1.ª venda | 👤 Fase 5 completa (Livro de Reclamações, RAL, empresa identificada) |
