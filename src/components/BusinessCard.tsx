import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  ChevronRight,
  Clock,
  Globe,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Music2,
  ShoppingBag,
  UserPlus,
} from "lucide-react";
import { CardQr } from "@/components/CardQr";
import { BRAND_FOOTER_TEXT, BRAND_INSTAGRAM_URL } from "@/lib/brand";
import {
  applyTierRules,
  cardActions,
  initials,
  qrValue,
  readableOn,
  readableTextOn,
  slugify,
  type CardData,
  type LinkType,
  type QrTarget,
} from "@/lib/cards";
import {
  CUSTOM_AI_TEMPLATE_ID,
  DEFAULT_FONT,
  FONTS,
  getTemplate,
  templateFromTheme,
  TIER_RULES,
} from "@/lib/templates";
import { cn } from "@/lib/utils";

const ICONS: Record<LinkType, typeof MapPin> = {
  wa: MessageCircle,
  maps: MapPin,
  contact: UserPlus,
  ig: Instagram,
  tiktok: Music2,
  shopee: ShoppingBag,
  website: Globe,
  portfolio: Briefcase,
  linkedin: Linkedin,
  email: Mail,
  custom: Link2,
};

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

interface Props {
  card: CardData;
  /** "live": real links (public page). "preview": nothing is clickable, empty fields show samples. */
  mode: "live" | "preview";
  size?: "full" | "compact" | "public";
  /** Preview only: also show dimmed buttons and placeholders for fields not filled in yet. */
  showEmpty?: boolean;
  onSaveContact?: () => void;
  /** Live mode: called when a visitor taps a link button, with its type and visible label. */
  onAction?: (type: LinkType, label: string) => void;
  footer?: ReactNode;
  className?: string;
}

export function BusinessCard({
  card: raw,
  mode,
  size = "full",
  showEmpty = false,
  onSaveContact,
  onAction,
  footer,
  className,
}: Props) {
  const card = applyTierRules(raw);
  // "Template Kreasiku": the SUPER PRO card carries its own colour tokens.
  const aiTheme = card.templateId === CUSTOM_AI_TEMPLATE_ID ? card.customTheme : null;
  const t = aiTheme ? templateFromTheme(aiTheme) : getTemplate(card.templateId);
  const rules = TIER_RULES[card.tier];
  const wideGallery = rules.galleryAspectRatio > 1;
  const preview = mode === "preview";
  const compact = size === "compact";
  const publicView = size === "public";
  const font = aiTheme ? FONTS[aiTheme.fontFamily] : FONTS[card.font];
  const bodyFont = t.bodyFamily ?? (font.headingOnly ? FONTS[DEFAULT_FONT].family : font.family);
  // Templates can bring their own name font and capitals without unlocking the user's font choice.
  const headingFontFamily =
    t.headingFamily ?? (t.headingFont ? FONTS[t.headingFont].family : font.family);
  const headingTracking = t.headingCaps ? (compact ? "tracking-[0.1em]" : "tracking-[0.14em]") : "";
  const actions = cardActions(card).filter(
    (a) => a.type === "contact" || a.href || (preview && showEmpty),
  );

  // The page address is only known in the browser.
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const pageSlug = card.slug || slugify(card.businessName) || slugify(card.fullName) || "kartu";
  const pageUrl = `${origin}/${pageSlug}`;

  const btnBase = cn(
    "flex w-full items-center gap-2.5 border font-semibold transition-transform active:scale-[0.98] card-btn",
    t.buttonChevron ? "justify-start" : "justify-center",
    publicView
      ? "min-h-[44px] rounded-xl px-4 py-2.5 text-sm"
      : compact
        ? "min-h-10 px-3 text-[13px]"
        : "min-h-14 px-5 text-base",
  );
  const custom = card.buttonColor;
  // Template radius stays, except that flat templates get a soft 2xl corner.
  const buttonRadius =
    t.radius === "9999px" ? "9999px" : compact || publicView ? "0.75rem" : "1rem";
  const buttonBorderWidth = t.buttonBorderWidth ? `${t.buttonBorderWidth}px` : undefined;
  const palette = t.buttonPalette ?? [];
  // The first button is the highlighted one; templates can give the rest their own colours.
  const buttonStyle = (index: number): CSSProperties => {
    const paletteBg = palette.length ? palette[(index - 1) % palette.length] : undefined;
    const background = index === 0 ? custom || t.primaryBg : (paletteBg ?? t.buttonBg);
    const text = index === 0 ? t.primaryText : paletteBg ? "#111111" : t.buttonText;
    return {
      background,
      color:
        index === 0 && custom
          ? readableOn(custom)
          : readableTextOn(background, index === 0 ? t.primaryText : text),
      borderColor:
        index === 0
          ? (t.primaryBorder ?? (custom || t.buttonBorderWidth ? t.buttonBorder : "transparent"))
          : t.buttonBorder,
      borderWidth: buttonBorderWidth,
      borderRadius: buttonRadius,
      boxShadow: index === 0 ? t.primaryShadow : t.buttonShadow,
      backdropFilter: t.buttonBlur ? "blur(12px)" : undefined,
    };
  };

  const photoSize = publicView
    ? t.largePhoto
      ? "size-[96px] border-[3px]"
      : "size-[88px] border-[3px]"
    : t.largePhoto
      ? compact
        ? "size-28 border-[3px]"
        : "size-44 border-4"
      : compact
        ? "size-24 border-[3px]"
        : "size-36 border-4";

  const galleryTitle = t.galleryTitle ?? "Galeri";
  const showGalleryHint =
    preview && showEmpty && rules.maxGalleryPhotos > 0 && card.gallery.length === 0;
  const iconBtn = cn(
    "flex items-center justify-center rounded-full border",
    compact || publicView ? "size-8" : "size-11",
  );

  return (
    <div
      className={cn(
        "relative flex flex-col items-center overflow-hidden text-center",
        className,
        t.className,
      )}
      style={{ background: t.background, color: t.text, fontFamily: bodyFont }}
    >
      {t.backgroundImage && (
        <>
          {t.photoCard && t.photoFit === "contain" && (
            <img
              src={compact ? (t.backgroundImageThumb ?? t.backgroundImage) : t.backgroundImage}
              alt=""
              aria-hidden
              width={752}
              height={1392}
              loading={preview ? "lazy" : "eager"}
              decoding="async"
              className="pointer-events-none absolute inset-0 size-full scale-[1.15] object-cover object-center blur-[28px]"
            />
          )}
          <img
            src={compact ? (t.backgroundImageThumb ?? t.backgroundImage) : t.backgroundImage}
            alt=""
            aria-hidden
            width={752}
            height={1392}
            loading={preview ? "lazy" : "eager"}
            decoding="async"
            className={cn(
              "pointer-events-none absolute inset-0 size-full object-center",
              t.photoCard && t.photoFit === "contain"
                ? "object-contain [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_8%,black_92%,transparent_100%)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_8%,black_92%,transparent_100%)]"
                : "object-cover",
            )}
            style={{ opacity: t.photoCard ? 1 : 0.2 }}
          />
        </>
      )}
      {t.overlay && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: t.overlay }}
        />
      )}
      {/* Soft gradient ribbon; the round photo overlaps it for a bento-style header. */}
      {!t.hideBanner && (
        <div
          aria-hidden
          className={cn("w-full shrink-0", publicView ? "h-[72px]" : compact ? "h-16" : "h-24")}
          style={{
            background:
              t.bannerBg ??
              `linear-gradient(120deg, color-mix(in oklab, ${t.ring} 30%, #ffffff) 0%, color-mix(in oklab, ${t.accent ?? t.ring} 16%, #ffffff) 55%, color-mix(in oklab, ${t.ring} 26%, #ffffff) 100%)`,
          }}
        />
      )}
      {t.ornament && <div aria-hidden className={cn("card-ornament", `ornament-${t.ornament}`)} />}
      <div
        className={cn(
          "relative flex flex-col items-center",
          t.cardFrame
            ? publicView
              ? "m-2 w-[calc(100%-1rem)] rounded-3xl border border-white/60 shadow-[0_12px_28px_rgba(30,80,120,0.16)] backdrop-blur-xl"
              : "m-3 w-[calc(100%-1.5rem)] rounded-[2rem] border border-white/60 shadow-[0_18px_40px_rgba(30,80,120,0.18)] backdrop-blur-xl"
            : "w-full",
          t.hideBanner
            ? publicView
              ? "px-4 pb-6 pt-5"
              : compact
                ? "px-5 pb-7 pt-7"
                : "px-6 pb-10 pt-10"
            : publicView
              ? "-mt-9 px-4 pb-6"
              : compact
                ? "-mt-8 px-5 pb-7"
                : "-mt-14 px-6 pb-10",
        )}
        style={t.cardFrame ? { background: "rgba(255,255,255,0.18)" } : undefined}
      >
        {t.topLabel && (
          <p
            className={cn(
              "card-top-label font-semibold uppercase tracking-[0.28em]",
              publicView ? "mb-2 text-[10px]" : compact ? "mb-3 text-[10px]" : "mb-5 text-xs",
            )}
            style={{ color: t.muted }}
          >
            {t.topLabel}
          </p>
        )}
        <div
          className={cn(
            "shrink-0 overflow-hidden",
            t.photoShape === "squircle"
              ? "rounded-[28%]"
              : t.photoShape === "scallop"
                ? "photo-scallop"
                : t.photoShape === "pixel"
                  ? "photo-pixel"
                  : "rounded-full",
            photoSize,
          )}
          style={{
            borderColor: t.ring,
            boxShadow:
              t.photoGlow ??
              (t.doubleRing
                ? `0 0 0 5px ${t.background}, 0 0 0 8px ${t.ring}`
                : `0 0 0 4px color-mix(in oklab, ${t.ring} 22%, transparent)`),
          }}
        >
          {card.photo ? (
            <img
              src={card.photo}
              alt={`Foto profil ${card.fullName || card.businessName}`}
              width={160}
              height={160}
              loading={preview ? "lazy" : "eager"}
              decoding="async"
              fetchPriority={!preview && publicView ? "high" : undefined}
              className="size-full object-cover"
            />
          ) : (
            <div
              className={cn(
                "flex size-full items-center justify-center font-bold",
                publicView ? "text-2xl" : compact ? "text-2xl" : "text-4xl",
              )}
              style={{
                background: t.primaryBg,
                color: readableTextOn(t.primaryBg, t.primaryText),
              }}
            >
              {initials(card)}
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex w-full flex-col items-center",
            t.photoCard &&
              (publicView
                ? "mt-3 rounded-[1.4rem] border px-4 pb-5 pt-4"
                : compact
                  ? "mt-4 rounded-[1.5rem] border px-4 pb-6 pt-4"
                  : "mt-5 rounded-[1.75rem] border px-6 pb-8 pt-5"),
          )}
          style={
            t.photoCard && t.panel
              ? {
                  background: t.panel.bg,
                  borderColor: t.panel.border,
                  boxShadow: t.panel.shadow,
                }
              : undefined
          }
        >
          <h2
            className={cn(
              "leading-tight text-balance",
              publicView ? "mt-3.5" : "mt-5",
              publicView
                ? font.headingOnly
                  ? "text-2xl"
                  : t.headingCaps
                    ? "text-lg"
                    : "text-xl tracking-tight"
                : font.headingOnly
                  ? compact
                    ? "text-3xl"
                    : "text-5xl"
                  : compact
                    ? t.headingCaps
                      ? "text-lg"
                      : "text-xl tracking-tight"
                    : t.headingCaps
                      ? "text-2xl"
                      : "text-3xl tracking-tight",
              headingTracking,
              t.headingCaps && "w-full break-words uppercase",
            )}
            style={
              {
                fontWeight: font.headingOnly ? 400 : t.headingWeight,
                fontFamily: headingFontFamily,
                color: t.headingGradient ? "transparent" : t.headingColor,
                backgroundImage: t.headingGradient,
                backgroundClip: t.headingGradient ? "text" : undefined,
                WebkitBackgroundClip: t.headingGradient ? "text" : undefined,
                WebkitTextStroke: t.headingStroke
                  ? `${t.headingStroke.width}px ${t.headingStroke.color}`
                  : undefined,
                paintOrder: t.headingStroke ? "stroke fill" : undefined,
                textShadow: t.headingShadow,
              } as CSSProperties
            }
          >
            {card.fullName || (preview ? "Nama Profil" : "")}
          </h2>
          {card.businessName && (
            <p
              className={cn(
                "mt-1 font-semibold",
                publicView ? "text-xs" : compact ? "text-sm" : "text-lg",
              )}
              style={
                {
                  color: t.accent ?? t.ring,
                  WebkitTextStroke: t.accentStroke
                    ? `${t.accentStroke.width}px ${t.accentStroke.color}`
                    : undefined,
                  paintOrder: t.accentStroke ? "stroke fill" : undefined,
                  textShadow: t.accentShadow,
                } as CSSProperties
              }
            >
              {card.businessName}
            </p>
          )}
          {(card.role || preview || card.description) && (
            <div
              className={cn(
                "flex w-full flex-col items-center",
                t.textGlow &&
                  (publicView || compact ? "rounded-2xl px-3 py-2" : "rounded-3xl px-4 py-2"),
              )}
              style={t.textGlow ? { background: t.textGlow } : undefined}
            >
              {(card.role || preview) &&
                (t.rolePill ? (
                  <p
                    className={cn(
                      "mt-2 inline-flex items-center border-2 font-bold uppercase tracking-wide",
                      publicView || compact ? "px-2.5 py-0.5 text-[11px]" : "px-4 py-1 text-sm",
                    )}
                    style={{
                      borderColor: t.headingStroke?.color ?? t.text,
                      background: t.rolePillBg ?? t.primaryBg,
                      color: t.headingStroke?.color ?? t.text,
                      borderRadius: t.radius,
                    }}
                  >
                    {card.role || "Jabatan"}
                  </p>
                ) : (
                  <p
                    className={cn("mt-0.5", publicView || compact ? "text-xs" : "text-sm")}
                    style={{ color: t.roleColor ?? t.muted }}
                  >
                    {card.role || "Jabatan"}
                  </p>
                ))}
              {card.description && (
                <p
                  className={cn(
                    "max-w-xs text-pretty",
                    publicView
                      ? "mx-auto mt-2 max-w-sm text-xs leading-relaxed"
                      : cn("mt-3", compact ? "text-xs" : "text-sm"),
                  )}
                  style={{ color: t.muted }}
                >
                  {card.description}
                </p>
              )}
            </div>
          )}
          {card.hours && (
            <p
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1",
                publicView ? "mt-2 text-[11px]" : cn("mt-3", compact ? "text-[11px]" : "text-xs"),
              )}
              style={{
                borderColor: t.hoursStyle?.border ?? t.buttonBorder,
                borderWidth: t.hoursStyle ? 2 : undefined,
                background: t.hoursStyle?.bg,
                color: t.hoursStyle?.text ?? t.text,
              }}
            >
              <Clock className="size-3.5 shrink-0" aria-hidden />
              {card.hours}
            </p>
          )}

          {t.promoBanner && (card.promo || (preview && showEmpty)) && (
            <p
              className={cn(
                "flex w-full items-center justify-center gap-2 border-2 border-dashed font-bold",
                publicView
                  ? "mt-3 px-3 py-2 text-xs"
                  : compact
                    ? "mt-4 px-3 py-2 text-xs"
                    : "mt-6 px-4 py-3 text-sm",
                !card.promo && "opacity-50",
              )}
              style={{
                borderColor: t.primaryBg,
                color: t.accent ?? t.text,
                borderRadius: t.radius,
                background: "rgba(255,255,255,0.6)",
              }}
            >
              <Megaphone className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 text-pretty">
                {card.promo || "Teks promo Anda tampil di sini"}
              </span>
            </p>
          )}

          <div
            className={cn(
              "flex w-full flex-col",
              publicView ? "mt-4 gap-2.5" : compact ? "mt-5 gap-2" : "mt-7 gap-3",
            )}
          >
            {actions.map((a, i) => {
              const Icon = ICONS[a.type];
              const style = buttonStyle(i);
              const content = (
                <>
                  <Icon
                    className={
                      publicView
                        ? "size-[18px] shrink-0"
                        : compact
                          ? "size-4 shrink-0"
                          : "size-5 shrink-0"
                    }
                    style={t.buttonIconColor ? { color: ICON_COLORS[a.type] } : undefined}
                    aria-hidden
                  />
                  <span>{a.label}</span>
                  {t.buttonChevron && (
                    <ChevronRight
                      className={cn(
                        "ml-auto shrink-0",
                        publicView ? "size-[18px]" : compact ? "size-4" : "size-5",
                      )}
                      aria-hidden
                    />
                  )}
                </>
              );
              if (a.type === "contact") {
                return preview ? (
                  <div key={a.type} className={btnBase} style={style}>
                    {content}
                  </div>
                ) : (
                  <button
                    key={a.type}
                    type="button"
                    onClick={() => {
                      onAction?.("contact", a.label);
                      onSaveContact?.();
                    }}
                    className={cn(btnBase, "cursor-pointer")}
                    style={style}
                  >
                    {content}
                  </button>
                );
              }
              return preview || !a.href ? (
                <div key={a.type} className={cn(btnBase, !a.href && "opacity-45")} style={style}>
                  {content}
                </div>
              ) : (
                <a
                  key={a.type}
                  href={a.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onAction?.(a.type, a.label)}
                  className={btnBase}
                  style={style}
                >
                  {content}
                </a>
              );
            })}
          </div>

          {(card.gallery.length > 0 || showGalleryHint) && (
            <section
              className={cn("w-full", publicView ? "mt-5" : compact ? "mt-5" : "mt-8")}
              aria-label={galleryTitle}
            >
              <h3
                className={cn(
                  "font-bold uppercase tracking-wider",
                  publicView || compact ? "text-[11px]" : "text-xs",
                )}
                style={{ color: t.accent ?? t.ring, textShadow: t.accentShadow }}
              >
                {galleryTitle}
              </h3>
              <div
                className={cn(
                  "mt-2",
                  wideGallery
                    ? "flex w-full flex-col gap-2"
                    : cn("grid grid-cols-2", publicView || compact ? "gap-2" : "gap-3"),
                )}
              >
                {card.gallery.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${galleryTitle} ${i + 1}`}
                    width={wideGallery ? 1200 : 240}
                    height={wideGallery ? 675 : 240}
                    loading="lazy"
                    decoding="async"
                    className={cn(
                      "w-full border object-cover",
                      wideGallery ? "aspect-[16/9]" : "aspect-square",
                    )}
                    style={{ borderColor: t.buttonBorder, borderRadius: `min(${t.radius}, 1rem)` }}
                  />
                ))}
                {showGalleryHint &&
                  Array.from({
                    length: wideGallery
                      ? Math.min(rules.maxGalleryPhotos, 3)
                      : rules.maxGalleryPhotos,
                  }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex w-full items-center justify-center border border-dashed text-[11px] opacity-60",
                        wideGallery ? "aspect-[16/9]" : "aspect-square",
                      )}
                      style={{
                        borderColor: t.buttonBorder,
                        borderRadius: `min(${t.radius}, 1rem)`,
                      }}
                    >
                      Foto {i + 1}
                    </div>
                  ))}
              </div>
            </section>
          )}

          {rules.qr && (
            <div className={cn("w-full", publicView ? "mt-5" : compact ? "mt-5" : "mt-8")}>
              <CardQr
                value={qrValue(card, pageUrl)}
                description={QR_TEXT[card.qrTarget]}
                compact={compact}
                publicView={publicView}
                interactive={!preview}
                fileName={`qr-${pageSlug}.png`}
                {...(t.qrPanel ? { panel: t.qrPanel } : {})}
                {...(t.qrLayout ? { layout: t.qrLayout } : {})}
                {...(t.qrTitle ? { title: t.qrTitle } : {})}
              />
            </div>
          )}

          {footer}

          {rules.brandFooter && (
            <div
              className={cn(
                "flex flex-col items-center gap-2",
                publicView ? "mt-5 gap-1.5" : compact ? "mt-6" : "mt-8",
              )}
              style={{ fontFamily: FONTS[DEFAULT_FONT].family }}
            >
              <p
                className={publicView || compact ? "text-[11px]" : "text-xs"}
                style={{ color: t.muted }}
              >
                {BRAND_FOOTER_TEXT}
              </p>
              <div className="flex items-center gap-2" style={{ color: t.text }}>
                {preview ? (
                  <>
                    <span className={iconBtn} style={{ borderColor: t.buttonBorder }}>
                      <Instagram className="size-4" aria-hidden />
                    </span>
                    <span className={iconBtn} style={{ borderColor: t.buttonBorder }}>
                      <Globe className="size-4" aria-hidden />
                    </span>
                  </>
                ) : (
                  <>
                    <a
                      href={BRAND_INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram KartuBisnisKu"
                      className={iconBtn}
                      style={{ borderColor: t.buttonBorder }}
                    >
                      <Instagram className={publicView ? "size-4" : "size-5"} aria-hidden />
                    </a>
                    <Link
                      to="/"
                      aria-label="Website KartuBisnisKu"
                      className={iconBtn}
                      style={{ borderColor: t.buttonBorder }}
                    >
                      <Globe className={publicView ? "size-4" : "size-5"} aria-hidden />
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
