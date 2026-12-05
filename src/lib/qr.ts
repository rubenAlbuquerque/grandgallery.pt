import { renderSVG } from 'uqr';

/** QR code as an inline SVG string (dark modules on a light card, so any phone camera or door scanner reads it). */
export function qrSvg(text: string): string {
  return renderSVG(text, { ecc: 'M', border: 2, pixelSize: 8, whiteColor: '#F6E1B8', blackColor: '#0B0907' });
}
