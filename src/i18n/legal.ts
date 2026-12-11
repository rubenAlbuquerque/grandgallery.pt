// DRAFT legal copy. Must be reviewed before launch and completed with the data controller's
// details once the business entity exists. Placeholders are marked with {{…}}.
import type { Locale } from '.';

type Doc = { title: string; updated: string; sections: { h: string; p: string[] }[] };
const CONTROLLER = '{{RESPONSAVEL_NOME_NIF_MORADA}}';

export const privacy: Record<Locale, Doc> = {
  en: {
    title: 'Privacy Policy',
    updated: 'Draft - December 2026',
    sections: [
      { h: 'Who we are', p: [`Grand Gallery (“we”) runs this website. Data controller: ${CONTROLLER}. Contact: info@grandgallery.pt.`] },
      { h: 'What we collect', p: ['When you join the list: name, email, phone (to contact you about the event and, for promoters, for MB WAY payouts), whether you want to be a promoter and, if so, your Instagram username (so we can review your application), whether you want news about future chapters, the chapter page you came from, language, how you reached us (campaign parameters and the link of the person who invited you) and the date of your consent.', 'For security we store a one-way hash of your IP address, never the address itself.'] },
      { h: 'Why', p: ['To manage the waitlist and your position (consent).', 'To send you early access and information about the chapter you joined for (consent).', 'To run the promoter program, including counting friends who join and buy tickets and paying rewards (contract).', 'To prevent fraud and abuse (legitimate interest).', 'News about future chapters only if you ticked that option (consent).'] },
      { h: 'Who processes it', p: ['Netlify (hosting), Neon (database), Google (email delivery through Gmail, and an internal Google Sheets copy of the list used to manage it), Resend (email delivery), Cloudflare Turnstile (bot protection) and Plausible (cookie-free analytics). Some may process data outside the EU under the European Commission’s standard contractual clauses.'] },
      { h: 'How long', p: ['While you remain on the list. If you leave the list (the link at the bottom of our emails), we stop emailing you straight away and your record is marked as having left. To have your data deleted completely, write to info@grandgallery.pt: we delete it from our database and from the internal spreadsheet within 30 days, except what we must keep by law (e.g. promoter payouts).'] },
      { h: 'Your rights', p: ['Access, rectification, erasure, restriction, portability, objection and withdrawal of consent at any time - write to info@grandgallery.pt. You may also complain to the CNPD (cnpd.pt).'] },
      { h: 'Cookies', p: ['We only use essential cookies: your session on “Your seat”, the admin session, and the promoter code for 30 days when you arrive through a personal link. No advertising cookies.'] },
    ],
  },
  pt: {
    title: 'Política de Privacidade',
    updated: 'Rascunho - dezembro de 2026',
    sections: [
      { h: 'Quem somos', p: [`A Grand Gallery (“nós”) gere este website. Responsável pelo tratamento: ${CONTROLLER}. Contacto: info@grandgallery.pt.`] },
      { h: 'Que dados recolhemos', p: ['Quando entras na lista: nome, email, telemóvel (para te contactarmos sobre o evento e, no caso dos promoters, para pagamentos por MB WAY), se queres ser promoter e, nesse caso, o teu nome de utilizador do Instagram (para analisarmos o pedido), se queres novidades sobre próximos capítulos, a página de capítulo de onde vieste, idioma, como chegaste até nós (parâmetros de campanha e o link de quem te convidou) e a data do teu consentimento.', 'Por segurança guardamos um hash irreversível do teu endereço IP, nunca o endereço em si.'] },
      { h: 'Para quê', p: ['Gerir a lista de espera e a tua posição (consentimento).', 'Enviar-te o acesso antecipado e informação sobre o capítulo para o qual te inscreveste (consentimento).', 'Gerir o programa de promotores, incluindo contar amigos que entram e compram bilhete e pagar recompensas (contrato).', 'Prevenir fraude e abuso (interesse legítimo).', 'Novidades sobre próximos capítulos só se marcaste essa opção (consentimento).'] },
      { h: 'Quem trata os dados', p: ['Netlify (alojamento), Neon (base de dados), Google (envio de email através do Gmail e uma cópia interna da lista no Google Sheets, usada para a gerir), Resend (envio de email), Cloudflare Turnstile (proteção contra bots) e Plausible (estatísticas sem cookies). Alguns podem tratar dados fora da UE ao abrigo das cláusulas contratuais-tipo da Comissão Europeia.'] },
      { h: 'Durante quanto tempo', p: ['Enquanto estiveres na lista. Se saíres da lista (pelo link no fim dos nossos emails), deixamos de te enviar emails de imediato e o teu registo fica marcado como tendo saído. Para apagares os teus dados por completo, escreve para info@grandgallery.pt: apagamo-los da nossa base de dados e da folha de cálculo interna em 30 dias, exceto o que a lei obriga a guardar (ex.: pagamentos a promotores).'] },
      { h: 'Os teus direitos', p: ['Acesso, retificação, apagamento, limitação, portabilidade, oposição e retirada do consentimento a qualquer momento - escreve para info@grandgallery.pt. Podes também apresentar queixa à CNPD (cnpd.pt).'] },
      { h: 'Cookies', p: ['Usamos apenas cookies essenciais: a tua sessão em “O teu lugar”, a sessão de administração e o código do promotor durante 30 dias quando chegas por um link pessoal. Nenhum cookie de publicidade.'] },
    ],
  },
};

export const terms: Record<Locale, Doc> = {
  en: {
    title: 'Terms',
    updated: 'Draft - November 2026',
    sections: [
      { h: 'The list', p: ['Joining the list is free and does not guarantee a ticket. It gives early access to buy, by position, while tickets last. Tickets are sold by Shotgun under its own terms.'] },
      { h: 'Promoter program', p: ['Approved promoters get a personal link and a private promoter page. For each ticket bought through that link they earn a commission that depends on the ticket lot (€1 early access, €1.50 lot 1, €2 lot 2), once per ticket, per chapter.', 'Not counted: your own purchase, duplicate or fake accounts, and refunded or cancelled orders. Suspicious activity may be reviewed and rewards withheld.', 'Prizes per chapter, counted in tickets bought through the link for that chapter, and added together: 3 tickets, the promoter’s own ticket free (if already paid, we refund the price by MB WAY once the refund window closes); 5 tickets, a €5 bonus; 8 tickets, a €10 bonus; 10 tickets, a €15 bonus and VIP access. The promoter with the most tickets for a chapter also receives the winner perks shown in the promoters area, including choosing the date of the next party; ties go to whoever reached that number first.', 'Commissions and bonuses are paid by MB WAY to the phone you provide, 7 days after the chapter, once the refund window closes, from €5 accumulated; smaller amounts carry over to the next chapter.', 'We review promoter applications and may approve or decline them. Approved promoters appear in the promoter ranking, visible only to other approved promoters, with their first name, the initial of their last name, their tickets and their number of confirmed friends. To be removed from the ranking, write to info@grandgallery.pt.', 'We may change or end the program with notice on this page; rewards already earned are kept.'] },
      { h: 'Age', p: ['Chapters are 18+. Valid ID may be requested at the door.'] },
      { h: 'Contact', p: [`${CONTROLLER} · info@grandgallery.pt`] },
    ],
  },
  pt: {
    title: 'Termos',
    updated: 'Rascunho - novembro de 2026',
    sections: [
      { h: 'A lista', p: ['Entrar na lista é gratuito e não garante bilhete. Dá acesso antecipado à compra, por ordem de posição, enquanto houver bilhetes. Os bilhetes são vendidos pelo Shotgun, segundo os termos do Shotgun.'] },
      { h: 'Programa de promotores', p: ['Os promotores aprovados recebem um link pessoal e uma página de promoter privada. Por cada bilhete comprado através desse link ganham uma comissão que depende do lote do bilhete (1 € acesso antecipado, 1,50 € 1.º lote, 2 € 2.º lote), uma vez por bilhete, por capítulo.', 'Não contam: a tua própria compra, contas duplicadas ou falsas, e encomendas reembolsadas ou canceladas. Atividade suspeita pode ser analisada e as recompensas retidas.', 'Prémios por capítulo, contados em bilhetes comprados pelo link para esse capítulo, e cumulativos: 3 bilhetes, o bilhete do próprio promoter grátis (se já o tiver pago, devolvemos o valor por MB WAY depois de fechar o período de reembolsos); 5 bilhetes, 5 € de bónus; 8 bilhetes, 10 € de bónus; 10 bilhetes, 15 € de bónus e acesso VIP. O promoter com mais bilhetes num capítulo recebe ainda os prémios de vencedor indicados na área de promotores, incluindo escolher a data da próxima festa; em caso de empate, ganha quem atingiu esse número primeiro.', 'As comissões e os bónus são pagos por MB WAY para o telemóvel indicado, 7 dias depois do capítulo, após fechar o período de reembolsos, a partir de 5 € acumulados; valores menores passam para o capítulo seguinte.', 'Analisamos os pedidos para ser promoter e podemos aprová-los ou recusá-los. Os promotores aprovados aparecem no ranking de promotores, visível apenas para outros promotores aprovados, com o primeiro nome, a inicial do apelido, os bilhetes e o número de amigos confirmados. Para saíres do ranking, escreve para info@grandgallery.pt.', 'Podemos alterar ou terminar o programa com aviso nesta página; as recompensas já ganhas mantêm-se.'] },
      { h: 'Idade', p: ['Os capítulos são para maiores de 18. Pode ser pedida identificação válida à porta.'] },
      { h: 'Contacto', p: [`${CONTROLLER} · info@grandgallery.pt`] },
    ],
  },
};

/**
 * Added to the Privacy Policy only when Google Analytics is on (PUBLIC_GA_ID set):
 * appended to "Who processes it" and replaces "Cookies".
 */
export const gaPrivacy: Record<Locale, { processor: string; cookies: string[] }> = {
  en: {
    processor: 'If you accept analytics cookies, Google Analytics (Google Ireland Ltd.) measures how the site is used. It only loads after you accept, IP addresses are not stored, and data is kept for 14 months.',
    cookies: [
      'Essential cookies, always on: your session on “Your seat”, the admin session, and the promoter code for 30 days when you arrive through a personal link.',
      'Analytics cookies, only if you accept: Google Analytics (_ga, _ga_*), for up to 14 months. You can change your choice at any time with “Cookies” at the bottom of the page. No advertising cookies.',
    ],
  },
  pt: {
    processor: 'Se aceitares os cookies de estatística, o Google Analytics (Google Ireland Ltd.) mede como o site é usado. Só carrega depois de aceitares, não guarda endereços IP e os dados ficam guardados 14 meses.',
    cookies: [
      'Cookies essenciais, sempre ativos: a tua sessão em “O teu lugar”, a sessão de administração e o código do promotor durante 30 dias quando chegas por um link pessoal.',
      'Cookies de estatística, só se aceitares: Google Analytics (_ga, _ga_*), até 14 meses. Podes mudar a tua escolha a qualquer momento em “Cookies”, no fundo da página. Nenhum cookie de publicidade.',
    ],
  },
};
