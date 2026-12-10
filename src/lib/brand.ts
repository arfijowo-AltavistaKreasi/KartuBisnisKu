/** Links shown in the required footer of FREE cards and in the site footer. */
export const BRAND_INSTAGRAM_URL =
  "https://www.instagram.com/kartubisnisku?utm_source=qr&bqrl=MXdvNzNkbGF2N2c0bQ==";
export const BRAND_FOOTER_TEXT = "KartuBisnisKu dibuat oleh AltavistaKreasi";

/** Public address of the app; card links, printed QR codes and emails point here. */
export const SITE_URL = "https://kartubisnisku.my.id";

export function cardUrl(slug: string): string {
  return `${SITE_URL}/k/${slug}`;
}
