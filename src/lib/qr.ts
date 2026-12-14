import { encode, renderSVG } from 'uqr';

const DARK = '#12100C';
const LIGHT = '#F2E5C6';
/** Same settings for every rendering, so the page and the email hold exactly the same QR. */
const OPTS = { ecc: 'M', border: 2 } as const;

/** QR code as an inline SVG string (dark modules on a light card, so any phone camera or door scanner reads it). */
export function qrSvg(text: string): string {
  return renderSVG(text, { ...OPTS, pixelSize: 8, whiteColor: LIGHT, blackColor: DARK });
}

/** The QR modules (true = dark), border included. */
export const qrMatrix = (text: string): boolean[][] => encode(text, OPTS).data;

/**
 * The same QR as an HTML table, for emails: Gmail and Outlook show neither SVG nor data: images, and drawing it
 * in HTML needs no image library and no attachment. Each row is cut into runs of one colour (colspan), so the
 * whole QR stays around 25 KB (Gmail clips emails over 102 KB). The first row (border, all light) has one cell
 * per column: it fixes the column grid for every client. Attributes rather than CSS: Outlook reads them.
 */
export function qrTable(text: string, px = 220): string {
  const data = qrMatrix(text);
  const size = data.length;
  const cell = Math.max(3, Math.round(px / size));
  const td = (span: number, dark: boolean, first: boolean) =>
    `<td${span > 1 ? ` colspan=${span}` : ''} width=${span * cell}${first ? ` height=${cell}` : ''}${dark ? ` bgcolor=${DARK}` : ''}></td>`;
  const rows = data.map((row, y) => {
    let out = '';
    if (y === 0) {
      for (let x = 0; x < size; x++) out += td(1, row[x]!, x === 0);
    } else {
      for (let x = 0; x < size; ) {
        let n = 1;
        while (x + n < size && row[x + n] === row[x]) n++;
        out += td(n, row[x]!, x === 0);
        x += n;
      }
    }
    return `<tr style="font-size:0;line-height:0;mso-line-height-rule:exactly">${out}</tr>`;
  });
  const w = cell * size;
  return (
    `<table role="presentation" cellpadding=0 cellspacing=0 border=0 width=${w} bgcolor=${LIGHT} ` +
    `style="width:${w}px;border-collapse:collapse;table-layout:fixed;background:${LIGHT}">${rows.join('')}</table>`
  );
}
