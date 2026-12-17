import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Briefcase,
  ChevronRight,
  Clock,
  Download,
  Globe,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Music2,
  Share2,
  ShoppingBag,
  UserPlus,
} from "lucide-react";
import qrcode from "qrcode-generator";
import { BRAND_FOOTER_TEXT, BRAND_INSTAGRAM_URL, SITE_URL, cardUrl } from "./brand";
import {
  buildVCard,
  cardActions,
  DEMO_CARDS,
  initials,
  linkHref,
  normalizeWhatsApp,
  qrValue,
  readableOn,
  readableTextOn,
  type CardData,
  type LinkType,
  type QrTarget,
} from "./cards";
import { HttpError } from "./d1";
import { NOT_FOUND_CSS, PUBLIC_CARD_CSS } from "./public-card-css";
import { isReservedSlug, SLUG_PATTERN } from "./slugs";
import {
  CUSTOM_AI_TEMPLATE_ID,
  DEFAULT_FONT,
  FONTS,
  getTemplate,
  templateFromTheme,
  TIER_RULES,
  type CardTemplate,
  type CustomTheme,
  type FontId,
} from "./templates";

type IconComponent = ComponentType<{ size?: number }>;
const svgOf = (icon: IconComponent): string =>
  renderToStaticMarkup(createElement(icon, { size: 24 }));

const ICONS = {
  wa: svgOf(MessageCircle as IconComponent),
  maps: svgOf(MapPin as IconComponent),
  contact: svgOf(UserPlus as IconComponent),
  ig: svgOf(Instagram as IconComponent),
  tiktok: svgOf(Music2 as IconComponent),
  shopee: svgOf(ShoppingBag as IconComponent),
  website: svgOf(Globe as IconComponent),
  portfolio: svgOf(Briefcase as IconComponent),
  linkedin: svgOf(Linkedin as IconComponent),
  email: svgOf(Mail as IconComponent),
  custom: svgOf(Link2 as IconComponent),
  chevron: svgOf(ChevronRight as IconComponent),
  clock: svgOf(Clock as IconComponent),
  megaphone: svgOf(Megaphone as IconComponent),
  download: svgOf(Download as IconComponent),
  share: svgOf(Share2 as IconComponent),
  instagram: svgOf(Instagram as IconComponent),
  globe: svgOf(Globe as IconComponent),
} as const;

/** Brand colours for the link icons; some templates show them in colour. */
const ICON_COLORS: Record<LinkType, string> = {
  wa: "#25D366",
  ig: "#E1306C",
  tiktok: "#111111",
  maps: "#2C7BE5",
  website: "#2C7BE5",
  contact: "#3C6FA8",
  shopee: "#EE4D2D",
  portfolio: "#3C6FA8",
  linkedin: "#0A66C2",
  email: "#C1352B",
  custom: "#3C6FA8",
};

const QR_TEXT: Record<QrTarget, string> = {
  wa: "Scan untuk langsung chat WhatsApp.",
  ig: "Scan untuk buka Instagram saya.",
  page: "Scan untuk buka kartu digital ini.",
};

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only same-origin paths and http(s) URLs may be image sources; inline data URLs never reach the HTML. */
function safeSrc(value: string): string {
  const src = String(value ?? "").trim();
  if (/^\/(?!\/)[A-Za-z0-9/_.~-]+$/.test(src)) return src;
  if (/^https?:\/\//i.test(src)) return src;
  return "";
}

function withIconColor(svg: string, color: string): string {
  return svg.replace("<svg ", `<svg style="color:${esc(color)}" `);
}

function iconFor(type: LinkType, template: CardTemplate): string {
  const svg = ICONS[type];
  return template.buttonIconColor ? withIconColor(svg, ICON_COLORS[type]) : svg;
}

// ---- Fonts: only one family is downloaded per card ----

const FONT_SPECS: Record<string, { family: string; weights: string }> = {
  poppins: { family: "Poppins", weights: "400;500;600;700;800" },
  playfair: { family: "Playfair+Display", weights: "500;600;700" },
  montserrat: { family: "Montserrat", weights: "400;500;600;700;800" },
  greatvibes: { family: "Great+Vibes", weights: "400" },
  oswald: { family: "Oswald", weights: "400;500;600;700" },
  pressstart: { family: "Press+Start+2P", weights: "400" },
};

function primaryFontKey(
  template: CardTemplate,
  aiTheme: CustomTheme | null,
  card: CardData,
): string {
  if (aiTheme) return aiTheme.fontFamily;
  if (template.headingFamily) return "pressstart";
  if (template.headingFont && template.headingFont !== card.font) return template.headingFont;
  return card.font;
}

function googleFontHref(key: string): string {
  const spec = FONT_SPECS[key] ?? FONT_SPECS["poppins"]!;
  return `https://fonts.googleapis.com/css2?family=${spec.family}:wght@${spec.weights}&display=swap`;
}

// ---- QR code: rendered on the server as a small lazy <img> ----

function qrSvgDataUri(value: string): string {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 4;
  let path = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`;
    }
  }
  const total = count + quiet * 2;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${total * 8}" height="${total * 8}" viewBox="${-quiet} ${-quiet} ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect x="${-quiet}" y="${-quiet}" width="${total}" height="${total}" fill="#FFFFFF"/>` +
    `<path d="${path}" fill="#000000"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// ---- SEO head ----

function titleNameOf(card: CardData): string {
  const businessName = card.businessName.trim();
  const ownerName = card.fullName.trim();
  const role = card.role.trim();
  if (businessName && ownerName && businessName.toLowerCase() !== ownerName.toLowerCase()) {
    return `${businessName} - ${ownerName}`;
  }
  if (ownerName && role) return `${ownerName} - ${role}`;
  return ownerName || businessName || role;
}

function socialImage(card: CardData): string {
  const photo = safeSrc(card.photo);
  if (/^https?:\/\//i.test(photo)) return photo;
  if (photo.startsWith("/")) return `${SITE_URL}${photo}`;
  return `${SITE_URL}/favicon.png`;
}

function cardJsonLd(card: CardData, url: string, image: string): Record<string, unknown> {
  const businessName = card.businessName.trim();
  const ownerName = card.fullName.trim();
  const name = businessName || ownerName;
  const sameAs: string[] = [];
  let telephone = "";
  let email = "";
  for (const link of card.links) {
    const href = linkHref(link, card);
    if (!href) continue;
    if (link.type === "wa") telephone = `+${normalizeWhatsApp(link.value)}`;
    else if (link.type === "email") email = link.value.trim();
    else if (link.type !== "contact" && link.type !== "custom") sameAs.push(href);
  }
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": businessName ? "LocalBusiness" : "Person",
    name,
    description:
      card.description.trim() ||
      `${name}${card.role.trim() ? ` - ${card.role.trim()}` : ""}. Kartu nama digital resmi.`,
    url,
    image,
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(card.hours.trim() ? { openingHours: card.hours.trim() } : {}),
  };
  if (businessName && ownerName) data["founder"] = { "@type": "Person", name: ownerName };
  if (card.role.trim()) data["jobTitle"] = card.role.trim();
  return data;
}

// ---- Card HTML (mirrors BusinessCard live mode) ----

function buttonCss(t: CardTemplate, card: CardData, index: number): string {
  const custom = card.buttonColor;
  const buttonRadius = t.radius === "9999px" ? "9999px" : "1rem";
  const palette = t.buttonPalette ?? [];
  const paletteBg = palette.length ? palette[(index - 1) % palette.length] : undefined;
  const background = index === 0 ? custom || t.primaryBg : (paletteBg ?? t.buttonBg);
  const text = index === 0 ? t.primaryText : paletteBg ? "#111111" : t.buttonText;
  const color =
    index === 0 && custom
      ? readableOn(custom)
      : readableTextOn(background, index === 0 ? t.primaryText : text);
  const borderColor =
    index === 0
      ? (t.primaryBorder ?? (custom || t.buttonBorderWidth ? t.buttonBorder : "transparent"))
      : t.buttonBorder;
  const parts = [
    `background:${background}`,
    `color:${color}`,
    `border-color:${borderColor}`,
    t.buttonBorderWidth ? `border-width:${t.buttonBorderWidth}px` : "",
    `border-radius:${buttonRadius}`,
    index === 0 && t.primaryShadow ? `box-shadow:${t.primaryShadow}` : "",
    index !== 0 && t.buttonShadow ? `box-shadow:${t.buttonShadow}` : "",
    t.buttonBlur ? "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)" : "",
  ];
  return parts.filter(Boolean).join(";");
}

function renderActions(card: CardData, t: CardTemplate): string {
  const actions = cardActions(card).filter((action) => action.type === "contact" || action.href);
  if (actions.length === 0) return "";
  const chevron = t.buttonChevron
    ? `<span class="pc-chevron" aria-hidden="true">${ICONS.chevron}</span>`
    : "";
  const items = actions
    .map((action, index) => {
      const style = buttonCss(t, card, index);
      const classes = `pc-btn ${t.buttonChevron ? "pc-btn-start" : "pc-btn-center"}`;
      const inner = `${iconFor(action.type, t)}<span>${esc(action.label)}</span>${chevron}`;
      if (action.type === "contact") {
        return `<button type="button" id="pc-contact" class="${classes}" style="${esc(style)}" data-track="contact" data-label="${esc(action.label)}">${inner}</button>`;
      }
      return `<a href="${esc(action.href)}" target="_blank" rel="noopener noreferrer" class="${classes}" style="${esc(style)}" data-track="${esc(action.type)}" data-label="${esc(action.label)}">${inner}</a>`;
    })
    .join("");
  return `<div class="pc-actions">${items}</div>`;
}

function renderGallery(card: CardData, t: CardTemplate): string {
  const images = card.gallery
    .map((src, index) => ({ src: safeSrc(src), index }))
    .filter((item) => item.src);
  if (images.length === 0) return "";
  const title = t.galleryTitle ?? "Galeri";
  const radius = `min(${t.radius}, 1rem)`;
  const cells = images
    .map(
      (item) =>
        `<img src="${esc(item.src)}" alt="${esc(title)} ${item.index + 1}" width="240" height="240" loading="lazy" decoding="async" style="border-color:${esc(t.buttonBorder)};border-radius:${esc(radius)}">`,
    )
    .join("");
  return `<section class="pc-gallery" aria-label="${esc(title)}"><h3 style="color:${esc(t.accent ?? t.ring)}${t.accentShadow ? `;text-shadow:${esc(t.accentShadow)}` : ""}">${esc(title)}</h3><div class="pc-grid">${cells}</div></section>`;
}

function renderQr(card: CardData, slug: string, t: CardTemplate): string {
  const rules = TIER_RULES[card.tier];
  if (!rules.qr) return "";
  const value = qrValue(card, cardUrl(slug));
  const panel = t.qrPanel ?? {
    bg: "#FFFFFF",
    text: "#1A1A1A",
    buttonBg: "#171717",
    buttonText: "#FFFFFF",
  };
  const stacked = t.qrLayout === "stack";
  const title = t.qrTitle ?? "Scan QR Saya";
  const description = QR_TEXT[card.qrTarget];
  const file = `qr-${slug || "kartu"}.png`;
  return (
    `<div class="pc-qr"><div class="${stacked ? "pc-qr-stack" : "pc-qr-panel"}" style="background:${esc(panel.bg)};color:${esc(panel.text)}${panel.border ? `;border:3px solid ${esc(panel.border)}` : ""}${panel.shadow ? `;box-shadow:${esc(panel.shadow)}` : ""}">` +
    `<img id="pc-qr-img" class="pc-qr-img" src="${qrSvgDataUri(value)}" alt="QR Code kartu" width="124" height="124" loading="lazy" decoding="async">` +
    `<div style="min-width:0">` +
    `<p class="pc-qr-title">${esc(title)}</p>` +
    `<p class="pc-qr-desc">${esc(description)}</p>` +
    `<button type="button" id="pc-qr-download" class="pc-qr-btn" data-file="${esc(file)}" style="background:${esc(panel.buttonBg)};color:${esc(panel.buttonText)}">${ICONS.download}Download</button>` +
    `</div></div></div>`
  );
}

function renderAbout(card: CardData, t: CardTemplate): string {
  const aboutName = card.businessName.trim() || card.fullName.trim();
  const aboutRole = card.role.trim();
  const aboutHours = card.hours.trim();
  const aboutDescription =
    card.description.trim() ||
    `${aboutName}${aboutRole ? ` adalah ${aboutRole}` : ""}. Simpan kontak, lihat lokasi, dan buka semua link resmi ${aboutName} di halaman kartu digital ini.`;
  const rows: string[] = [];
  if (aboutRole) {
    rows.push(`<div><dt>Bidang usaha: </dt><dd>${esc(aboutRole)}</dd></div>`);
  }
  if (aboutHours) {
    rows.push(`<div><dt>Jam operasional: </dt><dd>${esc(aboutHours)}</dd></div>`);
  }
  if (card.businessName.trim() && card.fullName.trim()) {
    rows.push(`<div><dt>Pemilik: </dt><dd>${esc(card.fullName.trim())}</dd></div>`);
  }
  const dl = rows.length ? `<dl>${rows.join("")}</dl>` : "";
  const cta =
    card.tier === "free"
      ? `<a href="/buat" class="pc-cta" style="border-color:${esc(t.buttonBorder)};color:${esc(t.text)}">Buat Kartu Seperti Ini - Gratis</a>`
      : "";
  return (
    `<section class="pc-about" style="border-color:${esc(t.aboutBorder ?? t.buttonBorder)};${t.aboutBg ? `background:${esc(t.aboutBg)};border:1px solid ${esc(t.aboutBorder ?? t.buttonBorder)};border-radius:1rem;padding:.875rem;` : ""}" aria-labelledby="tentang-kartu">` +
    `<h2 id="tentang-kartu" style="color:${esc(t.accent ?? t.text)}">Tentang ${esc(aboutName)}</h2>` +
    `<p style="color:${esc(t.muted)}">${esc(aboutDescription)}</p>` +
    dl +
    `<div><button type="button" class="pc-share" id="pc-share" style="border-color:${esc(t.buttonBorder)};color:${esc(t.text)}">${ICONS.share}<span>Bagikan Kartu</span></button></div>` +
    cta +
    `</section>`
  );
}

function renderBrandFooter(t: CardTemplate): string {
  return (
    `<div class="pc-brand">` +
    `<p style="color:${esc(t.muted)}">${esc(BRAND_FOOTER_TEXT)}</p>` +
    `<div class="pc-brand-icons" style="color:${esc(t.text)}">` +
    `<a href="${esc(BRAND_INSTAGRAM_URL)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram KartuBisnisKu" class="pc-icon-link" style="border-color:${esc(t.buttonBorder)}">${ICONS.instagram}</a>` +
    `<a href="/" aria-label="Website KartuBisnisKu" class="pc-icon-link" style="border-color:${esc(t.buttonBorder)}">${ICONS.globe}</a>` +
    `</div></div>`
  );
}

const CLIENT_JS = `(function(){
var d=document.getElementById("pc-data");if(!d)return;
var data={};try{data=JSON.parse(d.textContent||"{}")}catch(e){}
var slug=data.slug||"";
function track(kind,button,label){try{var body={slug:slug,kind:kind};if(button)body.button=button;if(label)body.label=label;fetch("/api/cards/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),keepalive:true}).catch(function(){})}catch(e){}}
track("view");
try{if(new URLSearchParams(location.search).get("src")==="qr")track("qr_scan")}catch(e){}
document.addEventListener("click",function(e){var el=e.target&&e.target.closest?e.target.closest("[data-track]"):null;if(!el)return;track("click",el.getAttribute("data-track"),el.getAttribute("data-label")||"")});
var contact=document.getElementById("pc-contact");
if(contact)contact.addEventListener("click",function(){try{var blob=new Blob([data.vcard||""],{type:"text/vcard;charset=utf-8"});var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download=(slug||"kontak")+".vcf";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},30000)}catch(e){}});
var qrBtn=document.getElementById("pc-qr-download");
if(qrBtn)qrBtn.addEventListener("click",function(){var img=document.getElementById("pc-qr-img");if(!img)return;var c=document.createElement("canvas"),n=1024;c.width=n;c.height=n;var ctx=c.getContext("2d");if(!ctx)return;ctx.fillStyle="#fff";ctx.fillRect(0,0,n,n);ctx.drawImage(img,0,0,n,n);c.toBlob(function(b){if(!b)return;var u=URL.createObjectURL(b);var a=document.createElement("a");a.href=u;a.download=qrBtn.getAttribute("data-file")||"qr.png";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},30000)},"image/png")});
var share=document.getElementById("pc-share");
if(share)share.addEventListener("click",function(){var label=share.querySelector("span");var url=location.href;function done(t){if(label)label.textContent=t;setTimeout(function(){if(label)label.textContent="Bagikan Kartu"},2200)}function copy(){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){done("Link disalin!")},function(){done("Salin: "+url)})}else{done(url)}}if(navigator.share){navigator.share({title:document.title,url:url}).catch(copy)}else{copy()}});
})();`;

function renderCardBody(card: CardData, slug: string, isDemo: boolean): string {
  const aiTheme = card.templateId === CUSTOM_AI_TEMPLATE_ID ? card.customTheme : null;
  const t = aiTheme ? templateFromTheme(aiTheme) : getTemplate(card.templateId);
  const rules = TIER_RULES[card.tier];
  const font = aiTheme ? FONTS[aiTheme.fontFamily] : FONTS[card.font];
  const bodyFont = t.bodyFamily ?? (font.headingOnly ? FONTS[DEFAULT_FONT].family : font.family);
  const headingFontFamily =
    t.headingFamily ?? (t.headingFont ? FONTS[t.headingFont].family : font.family);
  const headingClasses = [
    "pc-name",
    font.headingOnly ? "pc-name-script" : "",
    t.headingCaps ? "pc-name-caps" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const headingStyle = [
    `font-weight:${font.headingOnly ? 400 : t.headingWeight}`,
    `font-family:${headingFontFamily}`,
    t.headingGradient ? "color:transparent" : `color:${t.headingColor}`,
    t.headingGradient ? `background-image:${t.headingGradient}` : "",
    t.headingGradient ? "background-clip:text;-webkit-background-clip:text" : "",
    t.headingStroke
      ? `-webkit-text-stroke:${t.headingStroke.width}px ${t.headingStroke.color};paint-order:stroke fill`
      : "",
    t.headingShadow ? `text-shadow:${t.headingShadow}` : "",
  ]
    .filter(Boolean)
    .join(";");

  const photoSrc = safeSrc(card.photo);
  const photoBoxShadow =
    t.photoGlow ??
    (t.doubleRing
      ? `0 0 0 3px ${t.background}, 0 0 0 6px ${t.ring}`
      : `0 0 0 3px color-mix(in oklab, ${t.ring} 22%, transparent)`);
  const photoShapeClass =
    t.photoShape === "squircle"
      ? "pc-shape-squircle"
      : t.photoShape === "scallop"
        ? "photo-scallop"
        : t.photoShape === "pixel"
          ? "photo-pixel"
          : "pc-shape-round";
  const photoInner = photoSrc
    ? `<img src="${esc(photoSrc)}" alt="${esc(`Foto profil ${card.fullName || card.businessName}`)}" width="160" height="160" loading="eager" fetchpriority="high" decoding="async">`
    : `<div class="pc-initials" style="background:${esc(t.primaryBg)};color:${esc(readableTextOn(t.primaryBg, t.primaryText))}">${esc(initials(card))}</div>`;

  const photoContain = t.photoCard && t.photoFit === "contain";
  const photoBackground = t.backgroundImage
    ? (photoContain
        ? `<img aria-hidden="true" alt="" class="pc-bg-image pc-bg-blur" src="${esc(safeSrc(t.backgroundImage))}" width="752" height="1392" loading="eager" decoding="async">`
        : "") +
      `<img aria-hidden="true" alt="" class="pc-bg-image${t.photoCard ? " pc-bg-full" : ""}${photoContain ? " pc-bg-contain" : ""}" src="${esc(safeSrc(t.backgroundImage))}" width="752" height="1392" loading="eager" decoding="async">`
    : "";
  const overlay = t.overlay
    ? `<div aria-hidden="true" class="pc-bg-overlay" style="background:${esc(t.overlay)}"></div>`
    : "";
  const banner = !t.hideBanner
    ? `<div class="pc-banner" aria-hidden="true" style="background:${esc(
        t.bannerBg ??
          `linear-gradient(120deg, color-mix(in oklab, ${t.ring} 30%, #ffffff) 0%, color-mix(in oklab, ${t.accent ?? t.ring} 16%, #ffffff) 55%, color-mix(in oklab, ${t.ring} 26%, #ffffff) 100%)`,
      )}"></div>`
    : "";
  const ornament = t.ornament
    ? `<div aria-hidden="true" class="card-ornament ornament-${esc(t.ornament)}"></div>`
    : "";

  const topLabel = t.topLabel
    ? `<p class="card-top-label pc-top-label" style="color:${esc(t.muted)}">${esc(t.topLabel)}</p>`
    : "";
  const businessStyle = [
    `color:${t.accent ?? t.ring}`,
    t.accentStroke
      ? `-webkit-text-stroke:${t.accentStroke.width}px ${t.accentStroke.color};paint-order:stroke fill`
      : "",
    t.accentShadow ? `text-shadow:${t.accentShadow}` : "",
  ]
    .filter(Boolean)
    .join(";");
  const business = card.businessName
    ? `<p class="pc-business" style="${esc(businessStyle)}">${esc(card.businessName)}</p>`
    : "";
  const role = card.role
    ? t.rolePill
      ? `<p class="pc-role-pill" style="border-color:${esc(t.headingStroke?.color ?? t.text)};background:${esc(t.rolePillBg ?? t.primaryBg)};color:${esc(t.headingStroke?.color ?? t.text)};border-radius:${esc(t.radius)}">${esc(card.role)}</p>`
      : `<p class="pc-role" style="color:${esc(t.roleColor ?? t.muted)}">${esc(card.role)}</p>`
    : "";
  const description = card.description
    ? `<p class="pc-desc" style="color:${esc(t.muted)}">${esc(card.description)}</p>`
    : "";
  const roleAndDescription =
    role || description
      ? t.textGlow
        ? `<div class="pc-text-glow" style="background:${esc(t.textGlow)}">${role}${description}</div>`
        : role + description
      : "";
  const hours = card.hours
    ? `<p class="pc-hours" style="border-color:${esc(t.hoursStyle?.border ?? t.buttonBorder)};${t.hoursStyle ? "border-width:2px;" : ""}${t.hoursStyle?.bg ? `background:${esc(t.hoursStyle.bg)};` : ""}color:${esc(t.hoursStyle?.text ?? t.text)}">${ICONS.clock}${esc(card.hours)}</p>`
    : "";
  const promo =
    t.promoBanner && card.promo
      ? `<p class="pc-promo" style="border-color:${esc(t.primaryBg)};color:${esc(t.accent ?? t.text)};border-radius:${esc(t.radius)};background:rgba(255,255,255,0.6)">${ICONS.megaphone}<span>${esc(card.promo)}</span></p>`
      : "";

  const frameClass = t.cardFrame ? " pc-frame" : "";
  const rootClasses = ["pc-card", t.className ?? "", t.hideBanner ? "pc-no-banner" : ""]
    .filter(Boolean)
    .join(" ");
  const rootStyle = `background:${t.background};color:${t.text};font-family:${bodyFont}`;
  const innerStyle = t.cardFrame ? "background:rgba(255,255,255,0.18)" : "";
  const panelOpen =
    t.photoCard && t.panel
      ? `<div class="pc-panel" style="background:${esc(t.panel.bg)};border-color:${esc(t.panel.border)};${t.panel.shadow ? `box-shadow:${esc(t.panel.shadow)};` : ""}">`
      : t.photoCard
        ? `<div class="pc-panel">`
        : "";
  const panelClose = t.photoCard ? `</div>` : "";

  const back = isDemo ? `<a href="/" class="pc-back">← Kembali ke Halaman Utama</a>` : "";

  return (
    `<div class="pc-page" style="background:${esc(t.background)}">` +
    back +
    `<main class="pc-main">` +
    `<h1 class="sr-only">${esc(`${card.businessName.trim() || card.fullName.trim() || "Kartu"} - Kartu nama digital KartuBisnisKu`)}</h1>` +
    `<div class="${esc(rootClasses)}" style="${esc(rootStyle)}">` +
    photoBackground +
    overlay +
    banner +
    ornament +
    `<div class="pc-inner${frameClass}"${innerStyle ? ` style="${esc(innerStyle)}"` : ""}>` +
    topLabel +
    `<div class="pc-photo ${photoShapeClass} ${t.largePhoto ? "pc-photo-lg" : "pc-photo-sm"}" style="border-color:${esc(t.ring)};box-shadow:${esc(photoBoxShadow)}">${photoInner}</div>` +
    panelOpen +
    `<h2 class="${esc(headingClasses)}" style="${esc(headingStyle)}">${esc(card.fullName)}</h2>` +
    business +
    roleAndDescription +
    hours +
    promo +
    renderActions(card, t) +
    renderGallery(card, t) +
    renderQr(card, slug, t) +
    renderAbout(card, t) +
    (rules.brandFooter ? renderBrandFooter(t) : "") +
    panelClose +
    `</div></div></main></div>` +
    `<script id="pc-data" type="application/json">${JSON.stringify({ slug, vcard: buildVCard(card) }).replace(/</g, "\\u003c")}</script>` +
    `<script>${CLIENT_JS}</script>`
  );
}

export function renderPublicCardHtml(card: CardData, slug: string): string {
  const isDemo = DEMO_CARDS.some((demo) => demo.slug === slug);
  const url = cardUrl(slug);
  const titleName = titleNameOf(card);
  const title = titleName ? `${titleName} | KartuBisnisKu` : "Kartu Bisnis Digital | KartuBisnisKu";
  const description =
    card.description.trim() ||
    `Hubungi ${titleName || "bisnis ini"} lewat WhatsApp, lihat lokasi, simpan kontak, dan buka semua link resminya di KartuBisnisKu.`;
  const image = socialImage(card);
  const jsonLd = JSON.stringify(cardJsonLd(card, url, image)).replace(/</g, "\\u003c");

  const aiTheme = card.templateId === CUSTOM_AI_TEMPLATE_ID ? card.customTheme : null;
  const t = aiTheme ? templateFromTheme(aiTheme) : getTemplate(card.templateId);
  const fontKey = primaryFontKey(t, aiTheme, card);
  const fontHref = googleFontHref(fontKey);

  const body = renderCardBody(card, slug, isDemo);

  return (
    `<!doctype html><html lang="id"><head>` +
    `<meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1.0">` +
    `<title>${esc(title)}</title>` +
    `<meta name="description" content="${esc(description)}">` +
    `<meta name="author" content="AltavistaKreasi">` +
    `<meta property="og:title" content="${esc(title)}">` +
    `<meta property="og:description" content="${esc(description)}">` +
    `<meta property="og:type" content="profile">` +
    `<meta property="og:image" content="${esc(image)}">` +
    `<meta property="og:url" content="${esc(url)}">` +
    `<meta name="twitter:card" content="summary_large_image">` +
    `<meta name="twitter:title" content="${esc(title)}">` +
    `<meta name="twitter:description" content="${esc(description)}">` +
    `<meta name="twitter:image" content="${esc(image)}">` +
    `<link rel="canonical" href="${esc(url)}">` +
    `<link rel="icon" href="/favicon.png" type="image/png">` +
    `<link rel="preconnect" href="https://fonts.googleapis.com">` +
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` +
    `<link rel="preload" as="style" href="${esc(fontHref)}" onload="this.onload=null;this.rel='stylesheet'">` +
    `<noscript><link rel="stylesheet" href="${esc(fontHref)}"></noscript>` +
    `<style>${PUBLIC_CARD_CSS}</style>` +
    `<script type="application/ld+json">${jsonLd}</script>` +
    `</head><body>${body}</body></html>`
  );
}

function messagePage(heading: string, message: string): string {
  return (
    `<!doctype html><html lang="id"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1.0">` +
    `<meta name="robots" content="noindex"><title>${esc(heading)} | KartuBisnisKu</title>` +
    `<style>${NOT_FOUND_CSS}</style></head><body><div class="wrap"><div class="box">` +
    `<h1>${esc(heading)}</h1><p>${esc(message)}</p>` +
    `<a class="btn" href="/buat">Buat Kartu Bisnis Anda Gratis</a>` +
    `</div></div></body></html>`
  );
}

function htmlResponse(body: string | null, status: number, head = false): Response {
  return new Response(head ? null : body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Handles GET /[slug] directly in the Worker with a tiny SSR HTML response: no editor
 * JavaScript bundle, inline critical CSS, and a small vanilla script for card actions.
 * Returns null for every other path so the normal app routes keep working.
 */
export async function handlePublicCardRequest(request: Request): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  let slug = "";
  try {
    slug = decodeURIComponent(url.pathname.replace(/^\/+|\/+$/g, ""));
  } catch {
    return null;
  }
  if (!SLUG_PATTERN.test(slug) || isReservedSlug(slug)) return null;

  const accept = request.headers.get("accept") ?? "";
  if (accept && !accept.includes("text/html") && !accept.includes("*/*")) return null;

  const head = request.method === "HEAD";
  const demo = DEMO_CARDS.find((item) => item.slug === slug);
  if (demo) return htmlResponse(renderPublicCardHtml(demo, slug), 200, head);

  let card: CardData | null = null;
  try {
    const { loadPublicCard, resolveSlugRedirect } = await import("./cards-d1.server");
    const target = await resolveSlugRedirect(slug);
    if (target && target !== slug) {
      return new Response(null, {
        status: 301,
        headers: { Location: `/${encodeURIComponent(target)}` },
      });
    }
    card = await loadPublicCard(slug);
  } catch (error) {
    if (error instanceof HttpError) {
      return htmlResponse(
        messagePage("Kartu tidak bisa dibuka", error.message),
        error.status,
        head,
      );
    }
    console.error("Public card page failed", error);
    return htmlResponse(
      messagePage(
        "Kartu belum bisa dibuka",
        "Terjadi gangguan sebentar. Coba muat ulang halaman ini.",
      ),
      500,
      head,
    );
  }
  if (!card) {
    return htmlResponse(
      messagePage(
        "Kartu tidak ditemukan",
        "Alamat kartu ini belum terdaftar. Yuk buat kartu bisnis Anda sendiri.",
      ),
      404,
      head,
    );
  }
  return htmlResponse(renderPublicCardHtml(card, slug), 200, head);
}
