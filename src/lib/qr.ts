import { renderSVG } from 'uqr';

/** QR code as an inline SVG string (dark modules on a light card, so any phone camera or door scanner reads it). */
export function qrSvg(text: string): string {
  return renderSVG(text, { ecc: 'M', border: 2, pixelSize: 8, whiteColor: '#F6E1B8', blackColor: '#0B0907' });
}

/** The same QR as a PNG, for emails: Gmail and Outlook don't show SVG. */
export async function qrPng(text: string, width = 480): Promise<Buffer> {
  const { Resvg } = await import('@resvg/resvg-js');
  return Buffer.from(new Resvg(qrSvg(text), { fitTo: { mode: 'width', value: width } }).render().asPng());
}
