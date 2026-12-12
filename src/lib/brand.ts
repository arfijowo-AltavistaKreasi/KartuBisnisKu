/** The one official slogan of KartuBisnisKu. Use it on the home page, in meta tags and in the footer. */
export const BRAND_SLOGAN = "Link in Bio-nya Bisnis Indonesia";

/** AltavistaKreasi contact details shown on the home page. */
export const BRAND_EMAIL = "altavista.kreasi@gmail.com";
export const BRAND_WA_NUMBER = "6283178978953";
export const BRAND_WA_LABEL = "0831 7897 8953";

/** Links shown in the required footer of FREE cards and in the site footer. */
export const BRAND_INSTAGRAM_URL =
  "https://www.instagram.com/kartubisnisku?utm_source=qr&bqrl=MXdvNzNkbGF2N2c0bQ==";
export const BRAND_FOOTER_TEXT = "KartuBisnisKu dibuat oleh AltavistaKreasi";

/** Public address of the app; card links, printed QR codes and emails point here. */
export const SITE_URL = "https://kartubisnisku.my.id";

export function cardUrl(slug: string): string {
  return `${SITE_URL}/k/${slug}`;
}
