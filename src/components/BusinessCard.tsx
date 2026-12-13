import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Briefcase,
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
  LINK_TYPES,
  qrValue,
  readableOn,
  readableTextOn,
  slugify,
  whatsappHref,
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

const ORNAMENTS = {
  botanical:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cg fill='none' stroke='%23D4AF37' stroke-opacity='0.55' stroke-width='1.2' stroke-linecap='round'%3E%3Cpath d='M150 10C110 40 70 80 20 150'/%3E%3Cpath d='M120 36c-22-8-38-2-46 14 20 6 36 0 46-14z'/%3E%3Cpath d='M124 34c8 20 2 36-14 46-6-20 0-36 14-46z'/%3E%3Cpath d='M88 68c-22-6-38 0-44 16 20 6 34-2 44-16z'/%3E%3Cpath d='M92 66c8 20 2 36-14 44-6-18 0-34 14-44z'/%3E%3Cpath d='M58 102c-18-4-30 2-36 14 16 4 28-2 36-14z'/%3E%3Cpath d='M62 100c6 16 2 30-10 38-6-16-2-28 10-38z'/%3E%3C/g%3E%3C/svg%3E\")",
} as const;

const QR_TEXT: Record<QrTarget, string> = {
  wa: "Scan untuk langsung chat WhatsApp.",
  ig: "Scan untuk buka Instagram saya.",
  page: "Scan untuk buka kartu digital ini.",
};

interface Props {
  card: CardData;
  /** "live": real links (public page). "preview": nothing is clickable, empty fields show samples. */
  mode: "live" | "preview";
  size?: "full" | "compact";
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
  const preview = mode === "preview";
  const compact = size === "compact";
  const font = aiTheme ? FONTS[aiTheme.fontFamily] : FONTS[card.font];
  const bodyFont = font.headingOnly ? FONTS[DEFAULT_FONT].family : font.family;
  const actions = cardActions(card).filter(
    (a) => a.type === "contact" || a.href || (preview && showEmpty),
  );
  const waHref = whatsappHref(card);

  // The page address is only known in the browser.
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const pageSlug = card.slug || slugify(card.businessName) || slugify(card.fullName) || "kartu";
  const pageUrl = `${origin}/k/${pageSlug}`;

  const btnBase = cn(
    "flex w-full items-center justify-center gap-2.5 border font-semibold transition-transform active:scale-[0.98] card-btn",
    compact ? "min-h-10 px-3 text-[13px]" : "min-h-14 px-5 text-base",
  );
  const custom = card.buttonColor;
  // Template radius stays, except that flat templates get a soft 2xl corner.
  const buttonRadius = t.radius === "9999px" ? "9999px" : compact ? "0.75rem" : "1rem";
  const primaryStyle: CSSProperties = {
    background: custom || t.primaryBg,
    color: custom ? readableOn(custom) : readableTextOn(t.primaryBg, t.primaryText),
    borderColor: "transparent",
    borderRadius: buttonRadius,
    boxShadow: t.primaryShadow,
  };
  const secondaryStyle: CSSProperties = {
    background: t.buttonBg,
    color: readableTextOn(t.buttonBg, t.buttonText),
    borderColor: custom || t.buttonBorder,
    borderRadius: buttonRadius,
    boxShadow: t.buttonShadow,
    backdropFilter: t.buttonBlur ? "blur(12px)" : undefined,
  };

  const photoSize = t.largePhoto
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
    compact ? "size-8" : "size-11",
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
      {/* Soft gradient ribbon; the round photo overlaps it for a bento-style header. */}
      <div
        aria-hidden
        className={cn("w-full shrink-0", compact ? "h-16" : "h-24")}
        style={{
          background:
            t.bannerBg ??
            `linear-gradient(120deg, color-mix(in oklab, ${t.ring} 30%, #ffffff) 0%, color-mix(in oklab, ${t.accent ?? t.ring} 16%, #ffffff) 55%, color-mix(in oklab, ${t.ring} 26%, #ffffff) 100%)`,
        }}
      />
      {t.ornament && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 top-0 size-40 bg-no-repeat"
            style={{ backgroundImage: ORNAMENTS[t.ornament] }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-0 size-40 rotate-180 bg-no-repeat"
            style={{ backgroundImage: ORNAMENTS[t.ornament] }}
          />
        </>
      )}
      <div
        className={cn(
          "relative flex w-full flex-col items-center",
          compact ? "-mt-8 px-5 pb-7" : "-mt-14 px-6 pb-10",
        )}
      >
        <div
          className={cn("shrink-0 overflow-hidden rounded-full", photoSize)}
          style={{
            borderColor: t.ring,
            boxShadow: `0 0 0 4px color-mix(in oklab, ${t.ring} 22%, transparent)`,
          }}
        >
          {card.photo ? (
            <img
              src={card.photo}
              alt={`Foto profil ${card.fullName || card.businessName}`}
              width={288}
              height={288}
              className="size-full object-cover"
            />
          ) : (
            <div
              className={cn(
                "flex size-full items-center justify-center font-bold",
                compact ? "text-2xl" : "text-4xl",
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

        <h2
          className={cn(
            "mt-5 leading-tight text-balance",
            font.headingOnly
              ? compact
                ? "text-3xl"
                : "text-5xl"
              : compact
                ? "text-xl tracking-tight"
                : "text-3xl tracking-tight",
          )}
          style={{ fontWeight: font.headingOnly ? 400 : t.headingWeight, fontFamily: font.family }}
        >
          {card.fullName || (preview ? "Nama Profil" : "")}
        </h2>
        {card.businessName && (
          <p
            className={cn("mt-1 font-semibold", compact ? "text-sm" : "text-lg")}
            style={{ color: t.accent ?? t.ring }}
          >
            {card.businessName}
          </p>
        )}
        {(card.role || preview) && (
          <p className={cn("mt-0.5", compact ? "text-xs" : "text-sm")} style={{ color: t.muted }}>
            {card.role || "Jabatan"}
          </p>
        )}
        {card.description && (
          <p
            className={cn("mt-3 max-w-xs text-pretty", compact ? "text-xs" : "text-sm")}
            style={{ color: t.muted }}
          >
            {card.description}
          </p>
        )}
        {card.hours && (
          <p
            className={cn(
              "mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1",
              compact ? "text-[11px]" : "text-xs",
            )}
            style={{ borderColor: t.buttonBorder, color: t.text }}
          >
            <Clock className="size-3.5 shrink-0" aria-hidden />
            {card.hours}
          </p>
        )}

        {t.promoBanner && (card.promo || (preview && showEmpty)) && (
          <p
            className={cn(
              "flex w-full items-center justify-center gap-2 border-2 border-dashed font-bold",
              compact ? "mt-4 px-3 py-2 text-xs" : "mt-6 px-4 py-3 text-sm",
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
              {card.promo || "Teks promo kamu tampil di sini"}
            </span>
          </p>
        )}

        <div className={cn("flex w-full flex-col", compact ? "mt-5 gap-2" : "mt-7 gap-3")}>
          {actions.map((a, i) => {
            const Icon = ICONS[a.type];
            const style = i === 0 ? primaryStyle : secondaryStyle;
            const content = (
              <>
                <Icon className={compact ? "size-4 shrink-0" : "size-5 shrink-0"} aria-hidden />
                <span>{a.label}</span>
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
          <section className={cn("w-full", compact ? "mt-5" : "mt-8")} aria-label={galleryTitle}>
            <h3
              className={cn(
                "font-bold uppercase tracking-wider",
                compact ? "text-[11px]" : "text-xs",
              )}
              style={{ color: t.accent ?? t.ring }}
            >
              {galleryTitle}
            </h3>
            <div className={cn("mt-2 grid grid-cols-2", compact ? "gap-2" : "gap-3")}>
              {card.gallery.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`${galleryTitle} ${i + 1}`}
                  width={480}
                  height={480}
                  loading="lazy"
                  className="aspect-square w-full border object-cover"
                  style={{ borderColor: t.buttonBorder, borderRadius: `min(${t.radius}, 1rem)` }}
                />
              ))}
              {showGalleryHint &&
                [0, 1].map((i) => (
                  <div
                    key={i}
                    className="flex aspect-square w-full items-center justify-center border border-dashed text-[11px] opacity-60"
                    style={{ borderColor: t.buttonBorder, borderRadius: `min(${t.radius}, 1rem)` }}
                  >
                    Foto {i + 1}
                  </div>
                ))}
            </div>
          </section>
        )}

        {rules.qr && (
          <div className={cn("w-full", compact ? "mt-5" : "mt-8")}>
            <CardQr
              value={qrValue(card, pageUrl)}
              description={QR_TEXT[card.qrTarget]}
              compact={compact}
              interactive={!preview}
              fileName={`qr-${pageSlug}.png`}
            />
          </div>
        )}

        {footer}

        {rules.brandFooter && (
          <div
            className={cn("flex flex-col items-center gap-2", compact ? "mt-6" : "mt-8")}
            style={{ fontFamily: FONTS[DEFAULT_FONT].family }}
          >
            <p className={compact ? "text-[11px]" : "text-xs"} style={{ color: t.muted }}>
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
                    <Instagram className="size-5" aria-hidden />
                  </a>
                  <Link
                    to="/"
                    aria-label="Website KartuBisnisKu"
                    className={iconBtn}
                    style={{ borderColor: t.buttonBorder }}
                  >
                    <Globe className="size-5" aria-hidden />
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {card.floatingWa &&
        (preview ? showEmpty || waHref : waHref) &&
        (preview || !waHref ? (
          <span
            aria-hidden
            className={cn(
              "absolute flex items-center justify-center rounded-full bg-green-700 text-white shadow-lg",
              compact ? "bottom-3 right-3 size-11" : "bottom-5 right-5 size-14",
              !waHref && "opacity-50",
            )}
          >
            <MessageCircle className={compact ? "size-5" : "size-7"} />
          </span>
        ) : (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat WhatsApp"
            onClick={() => onAction?.("wa", LINK_TYPES.wa.label)}
            className="fixed bottom-5 right-[max(1.25rem,calc(50%-13rem))] z-20 flex size-14 items-center justify-center rounded-full bg-green-700 text-white shadow-lg transition-colors hover:bg-green-800 active:scale-95"
          >
            <MessageCircle className="size-7" aria-hidden />
          </a>
        ))}
    </div>
  );
}
