/**
 * Editorial settings. In Phase 2 these move to Sanity (siteSettings / chapter);
 * until then, edit them here.
 */
export type SalesStatus = 'waitlist' | 'onSale' | 'soldOut';

export const site = {
  domain: 'grandgallery.pt',
  contactEmail: 'info@grandgallery.pt',
  salesStatus: 'waitlist' as SalesStatus,
  /** Shotgun event/organiser URL. Empty = "Get tickets" CTA stays hidden. */
  shotgunUrl: '',
  /**
   * Social profiles. Empty URL = the icon in Contact shows "Soon" and is not a link.
   * Shotgun is the ticket button, not one of these icons.
   */
  social: {
    instagram: { url: 'https://www.instagram.com/grand.gallery.pt/', handle: '@grand.gallery.pt' },
    tiktok: { url: 'https://www.tiktok.com/@grand.gallery.pt', handle: '@grand.gallery.pt' },
    shotgun: { url: '', handle: 'Grand Gallery' },
    threads: { url: 'https://www.threads.com/@grand.gallery.pt', handle: '@grand.gallery.pt' },
    facebook: { url: 'https://www.facebook.com/profile.php?id=61597211261562', handle: 'Grand Gallery Lisboa' },
  },
  /** Places a promoter moves up per confirmed friend. */
  referralBoost: 10,
  /** Hide the public counter until the list has at least this many confirmed guests. */
  minCounter: 100,
  /** Promoter reward per friend who buys a ticket (Phase 3). */
  promoterRewardCents: 100,
  minPayoutCents: 500,
  minAge: 18,
  /** Discount on the next event for confirmed list members (%). */
  earlyAccessDiscountPct: 10,
  /**
   * Early access: tickets open to the list only, for `days` days, at the lowest price (no amount shown on the site).
   * `opensAt` (ISO, Lisbon time) drives the /waitlist countdown: before → "opens in", during → "closes in",
   * after → hidden. Empty = "date revealed to the list only", no countdown.
   * The page is static: the countdown switches state in the browser, no redeploy needed.
   */
  earlyAccess: { opensAt: '2026-12-20T20:00:00+00:00', days: 3 },
  /** Screen recording of the app (9:16 MP4 in /public/media, e.g. '/media/app-demo.mp4'). Empty = HTML mockup screens. */
  appDemoVideo: '',

  // ---------- guest page: night features (src/components/client/) ----------
  /** Bar loyalty card: "Buy N, get 1". */
  wallet: { stampsPerReward: 5 },
  /** Live Cam: longest clip a guest can send, in seconds. */
  liveCam: { maxSeconds: 5 },
  /** DJ Live Jukebox. Amounts in cents; null = "To be announced" on the page. */
  jukebox: {
    // TODO: price of a request not decided yet.
    basePriceCents: null as number | null,
    // TODO: bid increment not decided yet (null = any amount above the base).
    bidStepCents: null as number | null,
    // TODO: confirm the dedication length with whoever runs the screens.
    dedicationMaxChars: 80,
    currency: 'EUR',
  },
  /** Feedback form: the tags a guest can toggle. */
  feedback: {
    tags: [
      { key: 'music', label: { en: 'Music', pt: 'Música' } },
      { key: 'bar', label: { en: 'Bar', pt: 'Bar' } },
      { key: 'atmosphere', label: { en: 'Atmosphere', pt: 'Ambiente' } },
    ] as { key: string; label: L }[],
    // TODO: confirm the comment length.
    commentMaxChars: 280,
  },
};

type L = { en: string; pt: string };

/**
 * Promoter program. Everything the promoter pages show comes from here: edit freely.
 * Counting unit = tickets bought through the promoter's link for the current party (table ticket_sales).
 */
export const promoterProgram = {
  /** Thermometer milestones (tickets sold for one party). Every milestone reached adds up. */
  milestones: [
    { tickets: 3, reward: { en: 'Your ticket free', pt: 'Entrada grátis' }, cashCents: 0 },
    { tickets: 5, reward: { en: '€5 bonus', pt: '5 € de bónus' }, cashCents: 500 },
    { tickets: 8, reward: { en: '€10 bonus', pt: '10 € de bónus' }, cashCents: 1000 },
    { tickets: 10, reward: { en: '€15 bonus + VIP access', pt: '15 € de bónus + acesso VIP' }, cashCents: 1500 },
  ],
  /** Commission per ticket sold through the link, by ticket lot. `key` matches ticket_sales.lot. */
  lots: [
    { key: 'early', name: { en: 'Early access', pt: 'Acesso antecipado' }, commissionCents: 100 },
    { key: 'lote1', name: { en: 'Lot 1', pt: '1.º lote' }, commissionCents: 150 },
    { key: 'lote2', name: { en: 'Lot 2', pt: '2.º lote' }, commissionCents: 200 },
  ],
  /** Payout by MB WAY this many days after each party (once the refund window has closed). */
  payoutDaysAfterEvent: 7,
  /** What the promoter with the most tickets for a party wins. */
  winnerPerks: [
    { en: 'Choose the date of the next party', pt: 'Escolher a data da próxima festa' },
    { en: 'VIP table for you and 3 friends', pt: 'Mesa VIP para ti e 3 amigos' },
    { en: 'A bottle on the house', pt: 'Uma garrafa oferecida pela casa' },
    { en: 'Featured on the Grand Gallery Instagram', pt: 'Destaque no Instagram da Grand Gallery' },
  ],
  /** Promoter kit. Photos: keys in src/assets/photos (credited in MEDIA_CREDITS.md). */
  kit: {
    photos: ['grand-gallery-poster', 'pexels-787961', 'pexels-9391352'],
    /** Empty = "line-up revealed soon". */
    lineup: [] as string[],
    phrases: [
      {
        en: 'Carnival starts early this year. Grand Gallery is throwing the Carnival Heist in Lisbon - masks on. Get in through my link 👇',
        pt: 'Este ano o Carnaval começa mais cedo. A Grand Gallery vai fazer o Assalto ao Carnaval em Lisboa - máscara obrigatória. Entra pelo meu link 👇',
      },
      {
        en: 'Tickets open to the list first, at the lowest price. Join through my link before it goes up 🎭',
        pt: 'Os bilhetes abrem primeiro para a lista, ao preço mais baixo. Entra pelo meu link antes que suba 🎭',
      },
      {
        en: 'I’m going. You’re coming. Glitter, feathers and the best night of the year. My link 👇',
        pt: 'Eu vou. Tu vens. Brilho, plumas e a melhor noite do ano. O meu link 👇',
      },
    ] as L[],
  },
};

export type Chapter = {
  slug: string;
  /** Name per language (the moving banner always uses `en`). */
  name: L;
  subtitle: L;
  accent: string;
  accent2?: string;
  /** Lighter variant for text on the dark background (defaults to accent). */
  accentText?: string;
  status: 'next' | 'soon' | 'past';
  date?: string; // ISO
  dressCode: L;
  /** Short theme description, shown under "The room". */
  description: L;
};

/** Bordeaux: the house accent. The lighter tone is used for text on the dark background. */
export const BORDEAUX = '#8E1B2E';
export const BORDEAUX_TEXT = '#D2566A';

export const chapters: Chapter[] = [
  {
    slug: 'assalto-ao-carnaval',
    name: { en: 'Carnival Heist', pt: 'Assalto ao Carnaval' },
    subtitle: { en: 'Carnival starts here', pt: 'O Carnaval começa aqui' },
    accent: BORDEAUX,
    accent2: '#C9A45C',
    accentText: BORDEAUX_TEXT,
    status: 'next',
    date: '2027-01-30T22:00:00+00:00',
    dressCode: {
      en: 'Mask on. Glitter, feathers, harlequin. Come ready to take the house.',
      pt: 'Máscara obrigatória. Brilho, plumas, arlequim. Vem pronto para tomar a casa.',
    },
    description: {
      en: 'The house is taken over by masks, confetti and brass. A carnival heist where every corner hides a surprise.',
      pt: 'A casa é tomada por máscaras, confettis e metais. Um assalto de Carnaval onde cada canto esconde uma surpresa.',
    },
  },
  {
    slug: 'baile-de-mascaras',
    name: { en: 'Masquerade Ball', pt: 'Baile de Máscaras' },
    subtitle: { en: 'Modern Masquerade', pt: 'Baile de Máscaras Moderno' },
    accent: '#9B7BFF',
    status: 'soon',
    dressCode: { en: 'Black tie and a mask that hides just enough. Velvet, lace, opera gloves.', pt: 'Black tie e uma máscara que esconda só o suficiente. Veludo, renda, luvas de ópera.' },
    description: {
      en: 'Candlelight, velvet and secrets. A modern masquerade where nobody is quite who they seem.',
      pt: 'Luz de velas, veludo e segredos. Um baile de máscaras moderno onde ninguém é bem quem parece.',
    },
  },
  {
    slug: 'festa-branca',
    name: { en: 'White Party', pt: 'Festa Branca' },
    subtitle: { en: 'All White', pt: 'Tudo de branco' },
    accent: '#E8ECF5',
    status: 'soon',
    dressCode: { en: 'Head to toe in white. Linen, silk, crisp tailoring. No other colour at the door.', pt: 'Da cabeça aos pés de branco. Linho, seda, alfaiataria. Nenhuma outra cor à porta.' },
    description: {
      en: 'A room dressed entirely in white, lit like a summer night. Clean, bright and effortlessly elegant.',
      pt: 'Uma sala vestida toda de branco, iluminada como uma noite de verão. Limpa, luminosa e elegante sem esforço.',
    },
  },
  {
    slug: 'noite-de-casino',
    name: { en: 'Casino Night', pt: 'Noite de Casino' },
    subtitle: { en: 'High stakes', pt: 'Aposta alta' },
    accent: '#D4213A',
    accentText: '#E8566A',
    status: 'soon',
    dressCode: { en: 'Dress to win. Tuxedos, satin, red and black, a little Monte Carlo.', pt: 'Veste-te para ganhar. Smoking, cetim, vermelho e preto, um toque de Monte Carlo.' },
    description: {
      en: 'Green felt, roulette wheels and chips on the table. Play for fun, dance for real.',
      pt: 'Pano verde, roletas e fichas em cima da mesa. Joga a brincar, dança a sério.',
    },
  },
  {
    slug: 'anos-20',
    name: { en: 'The Roaring Twenties', pt: 'Anos 20' },
    subtitle: { en: 'The Great Gatsby', pt: 'O Grande Gatsby' },
    accent: '#C9A45C',
    status: 'soon',
    dressCode: { en: 'Flapper dresses, fringe, pearls, suspenders and slicked hair. Gold is always right.', pt: 'Vestidos de franjas, pérolas, suspensórios e cabelo penteado para trás. Dourado nunca falha.' },
    description: {
      en: 'Art deco, gold and jazz turned into dance music. A Gatsby party where the champagne never stops.',
      pt: 'Art déco, dourado e jazz transformado em música de dança. Uma festa à Gatsby onde o champanhe nunca para.',
    },
  },
  {
    slug: 'halloween',
    name: { en: 'Halloween', pt: 'Halloween' },
    subtitle: { en: 'After Dark', pt: 'Depois do escuro' },
    accent: '#FF6A13',
    status: 'soon',
    dressCode: { en: 'Full costume, no half measures. Elegant horror beats cheap scares.', pt: 'Fantasia completa, sem meias medidas. Terror elegante vale mais que sustos baratos.' },
    description: {
      en: 'The lights go down and the room turns dark and theatrical. Elegant horror, from the door to the dance floor.',
      pt: 'As luzes baixam e a sala fica escura e teatral. Terror elegante, da porta à pista.',
    },
  },
  {
    slug: 'tropical-night',
    name: { en: 'Tropical Night', pt: 'Tropical Night' },
    subtitle: { en: 'Heat, after hours', pt: 'Calor, depois de horas' },
    accent: '#18C29C',
    status: 'soon',
    dressCode: { en: 'Prints, florals, linen shirts open one button too many. Bring the summer.', pt: 'Padrões, flores, camisas de linho com um botão a mais aberto. Traz o verão.' },
    description: {
      en: 'Palm leaves, warm light and rhythms from the tropics. Summer arrives, whatever the month.',
      pt: 'Folhas de palmeira, luz quente e ritmos tropicais. O verão chega, seja qual for o mês.',
    },
  },
  {
    slug: 'festa-neon',
    name: { en: 'Neon Party', pt: 'Festa Néon' },
    subtitle: { en: 'Neon', pt: 'Néon' },
    accent: '#39FF14',
    status: 'soon',
    dressCode: { en: 'Fluorescent colours that glow under UV. White works too: it lights up.', pt: 'Cores fluorescentes que brilham com luz UV. Branco também serve: acende.' },
    description: {
      en: 'Black light, fluorescent paint and colour that glows in the dark. You become part of the light show.',
      pt: 'Luz negra, tinta fluorescente e cor que brilha no escuro. Passas a fazer parte do espetáculo de luz.',
    },
  },
  {
    slug: 'baile-funk',
    name: { en: 'Baile Funk', pt: 'Baile Funk' },
    subtitle: { en: 'Bass & Heat', pt: 'Grave e calor' },
    accent: '#FFC21A',
    status: 'soon',
    dressCode: { en: 'Football shirts, gold chains, cycling shorts, bucket hats. Rio energy.', pt: 'Camisolas de futebol, correntes douradas, calções de ciclismo, chapéus de pescador. Energia do Rio.' },
    description: {
      en: 'Heavy bass, Rio heat and a floor that never stops moving. Funk from the first beat to the last.',
      pt: 'Graves pesados, calor do Rio e uma pista que nunca para. Funk da primeira à última batida.',
    },
  },
  {
    slug: 'festa-dos-memes',
    name: { en: 'Meme Party', pt: 'Festa dos Memes' },
    subtitle: { en: 'The Meme Ball', pt: 'O baile dos memes' },
    accent: '#29B6FF',
    status: 'soon',
    dressCode: { en: 'Come as your favourite meme. The more recognisable, the better.', pt: 'Vem vestido do teu meme favorito. Quanto mais reconhecível, melhor.' },
    description: {
      en: 'The internet comes to life. The memes you know are on the walls, on the screens and on the guests.',
      pt: 'A internet ganha vida. Os memes que conheces estão nas paredes, nos ecrãs e nos convidados.',
    },
  },
  {
    slug: 'espuma-e-bolhas',
    name: { en: 'Foam & Bubbles', pt: 'Espuma & Bolhas' },
    subtitle: { en: 'Foam & Bubbles', pt: 'Espuma e bolhas' },
    accent: '#8FD3FF',
    status: 'soon',
    dressCode: { en: 'Light clothes you don’t mind getting wet. Swim-ready, white or iridescent.', pt: 'Roupa leve que possa molhar. Pronta para a água, branca ou iridescente.' },
    description: {
      en: 'Foam cannons, floating bubbles and lasers cutting through. The wettest night of the collection.',
      pt: 'Canhões de espuma, bolhas a flutuar e lasers a atravessar tudo. A noite mais molhada da coleção.',
    },
  },
  {
    slug: 'passagem-de-ano',
    name: { en: 'New Year’s Eve', pt: 'Passagem de Ano' },
    subtitle: { en: 'New Year’s Eve', pt: 'Passagem de Ano' },
    accent: '#F6E1B8',
    status: 'soon',
    dressCode: { en: 'Sequins, metallics and black tie. Midnight deserves your best look.', pt: 'Lantejoulas, metalizados e black tie. A meia-noite merece o teu melhor visual.' },
    description: {
      en: 'Gold, sparkle and a countdown the whole room shouts together. The year ends here, and starts here too.',
      pt: 'Dourado, brilho e uma contagem decrescente gritada pela sala inteira. O ano acaba aqui, e começa aqui também.',
    },
  },
];

export const nextChapter = chapters.find((c) => c.status === 'next')!;

/** Relative luminance (WCAG) of a #RRGGBB colour. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Colours for a chapter: fill, gradient partner, text on dark, and the colour that sits on top of the fill. */
export function chapterTheme(c: Chapter) {
  return {
    accent: c.accent,
    accent2: c.accent2 ?? c.accent,
    accentText: c.accentText ?? c.accent,
    onAccent: luminance(c.accent) > 0.3 ? '#0B0907' : '#F6E1B8',
  };
}

/** A chapter's name in the page language. */
export const chapterName = (c: Chapter, locale: 'en' | 'pt') => c.name[locale];

// ---------- media ----------
// Photo keys refer to files in src/assets/photos/<key>.webp (loaded automatically, see src/lib/photos.ts).
// Every photo must be listed in MEDIA_CREDITS.md with its source and licence.

/**
 * Hero background: a full-bleed carousel of photos (and videos) from the themes we run.
 * `pos` is the CSS object-position that keeps people in frame. Videos: MP4 in /public/media.
 */
export type HeroMedia =
  | { type: 'image'; photo: string; chapter: string; pos?: string; alt: L }
  | { type: 'video'; src: string; poster?: string; chapter: string; alt: L };
export const heroMedia: HeroMedia[] = [
  { type: 'image', photo: 'pexels-11556738', chapter: 'baile-funk', pos: '50% 35%', alt: { en: 'Friends with a disco ball on the dance floor', pt: 'Amigos com uma bola de espelhos na pista' } },
  { type: 'image', photo: 'pexels-29030549', chapter: 'halloween', pos: '45% 40%', alt: { en: 'Halloween party in skull masks', pt: 'Festa de Halloween com máscaras de caveira' } },
  { type: 'image', photo: 'pexels-787961', chapter: 'assalto-ao-carnaval', pos: '50% 35%', alt: { en: 'Friends in carnival masks', pt: 'Amigas com máscaras de carnaval' } },
  { type: 'image', photo: 'pexels-4307128', chapter: 'espuma-e-bolhas', pos: '50% 50%', alt: { en: 'Foam party with lasers', pt: 'Festa da espuma com lasers' } },
  { type: 'image', photo: 'pexels-5156606', chapter: 'festa-neon', pos: '50% 50%', alt: { en: 'Crowd under lights and confetti', pt: 'Multidão sob luzes e confettis' } },
  { type: 'image', photo: 'pexels-4306971', chapter: 'espuma-e-bolhas', pos: '50% 50%', alt: { en: 'Crowd at a foam party', pt: 'Multidão numa festa da espuma' } },
];

/** Photo per chapter (Chapters section). */
export const chapterPhotos: Record<string, { photo: string; pos?: string; alt: L }> = {
  'assalto-ao-carnaval': { photo: 'pexels-9391352', pos: '50% 25%', alt: { en: 'Guest in a harlequin mask', pt: 'Convidada com máscara de arlequim' } },
  'baile-de-mascaras': { photo: 'pexels-35661001', pos: '50% 30%', alt: { en: 'Masquerade couple in black tie', pt: 'Casal mascarado em black tie' } },
  'festa-branca': { photo: 'pexels-10622503', pos: '55% 40%', alt: { en: 'Guests dressed all in white', pt: 'Convidados vestidos de branco' } },
  'noite-de-casino': { photo: 'pexels-7594359', pos: '45% 50%', alt: { en: 'Guests at the roulette table', pt: 'Convidados na mesa de roleta' } },
  'anos-20': { photo: 'pexels-22857242', pos: '50% 45%', alt: { en: '1920s couple by the piano', pt: 'Casal anos 20 junto ao piano' } },
  halloween: { photo: 'pexels-29030549', pos: '40% 40%', alt: { en: 'Halloween party in skull masks', pt: 'Festa de Halloween com máscaras de caveira' } },
  'tropical-night': { photo: 'pexels-7294041', pos: '50% 35%', alt: { en: 'Friends in flower garlands', pt: 'Amigos com colares de flores' } },
  'festa-neon': { photo: 'pexels-20513978', pos: '35% 45%', alt: { en: 'Neon body paint under UV light', pt: 'Pintura néon sob luz UV' } },
  'baile-funk': { photo: 'pexels-30464449', pos: '50% 30%', alt: { en: 'Guest with a disco ball', pt: 'Convidada com uma bola de espelhos' } },
  'festa-dos-memes': { photo: 'pexels-18725268', pos: '50% 35%', alt: { en: 'Friends dressed as ghosts in sunglasses', pt: 'Amigos vestidos de fantasma com óculos de sol' } },
  'espuma-e-bolhas': { photo: 'pexels-4306971', pos: '50% 50%', alt: { en: 'Crowd at a foam party', pt: 'Multidão numa festa da espuma' } },
  'passagem-de-ano': { photo: 'pexels-3171736', pos: '50% 35%', alt: { en: 'Champagne toast with sparklers', pt: 'Brinde com champanhe e velas de faíscas' } },
};

/**
 * Experience carousel: friends at the party and guests dressed for it.
 * `ratio` sets each card's shape (cards share one height, so widths vary); `pos` keeps faces in frame.
 * `chapter` and `caption` are optional (caption is written by the business).
 */
export type ExperienceSlide = { photo: string; ratio: string; pos?: string; chapter?: string; caption?: L; alt: L };
export const experienceSlides: ExperienceSlide[] = [
  { photo: 'pexels-3419649', ratio: '4/5', pos: '50% 30%', alt: { en: 'Two friends in sequins by a gold curtain', pt: 'Duas amigas de lantejoulas junto a uma cortina dourada' } },
  { photo: 'pexels-6173868', ratio: '16/9', pos: '50% 35%', alt: { en: 'Friends dancing in a club', pt: 'Amigos a dançar numa discoteca' } },
  { photo: 'pexels-15797146', ratio: '9/16', pos: '50% 30%', alt: { en: 'Guest in a blue sequin dress', pt: 'Convidada com vestido de lantejoulas azul' } },
  { photo: 'pexels-3171815', ratio: '1/1', pos: '55% 40%', alt: { en: 'Friends raising their glasses', pt: 'Amigos a levantar os copos' } },
  { photo: 'pexels-9391354', ratio: '3/2', pos: '50% 35%', chapter: 'assalto-ao-carnaval', alt: { en: 'Three friends in carnival masks', pt: 'Três amigas com máscaras de carnaval' } },
  { photo: 'pexels-3402578', ratio: '3/4', pos: '50% 40%', alt: { en: 'Silver sequins and a mirror ball', pt: 'Lantejoulas prateadas e uma bola de espelhos' } },
  { photo: 'pexels-8041348', ratio: '4/3', pos: '50% 40%', alt: { en: 'Friends dancing under pink light', pt: 'Amigos a dançar sob luz rosa' } },
  { photo: 'pexels-14801125', ratio: '2/3', pos: '50% 35%', alt: { en: 'Guest in a sequin party dress', pt: 'Convidada com vestido de festa de lantejoulas' } },
  { photo: 'pexels-3171837', ratio: '16/9', pos: '50% 45%', chapter: 'passagem-de-ano', alt: { en: 'Toast under falling confetti', pt: 'Brinde debaixo de confettis' } },
  { photo: 'pexels-11556738', ratio: '4/5', pos: '50% 35%', alt: { en: 'Friends with a disco ball on the dance floor', pt: 'Amigos com uma bola de espelhos na pista' } },
  { photo: 'pexels-6405673', ratio: '1/1', pos: '50% 35%', alt: { en: 'Friends toasting with champagne', pt: 'Amigas a brindar com champanhe' } },
  { photo: 'pexels-7269213', ratio: '9/16', pos: '50% 40%', alt: { en: 'Dancing under red light', pt: 'A dançar sob luz vermelha' } },
];
