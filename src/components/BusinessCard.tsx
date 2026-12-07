import type { ReactNode } from "react";
import { Clock, Instagram, MapPin, MessageCircle, Music2, ShoppingBag, UserPlus } from "lucide-react";
import { cardActions, initials, type CardData } from "@/lib/cards";
import { getTemplate, type ActionKey } from "@/lib/templates";
import { cn } from "@/lib/utils";

const ICONS: Record<ActionKey, typeof MapPin> = {
  wa: MessageCircle,
  ig: Instagram,
  tiktok: Music2,
  shopee: ShoppingBag,
  maps: MapPin,
};

const ORNAMENT =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Cg fill='none' stroke='%238A9A78' stroke-opacity='0.22' stroke-width='1'%3E%3Cpath d='M28 4l7 17 17 7-17 7-7 17-7-17-17-7 17-7z'/%3E%3Crect x='16' y='16' width='24' height='24' transform='rotate(45 28 28)'/%3E%3C/g%3E%3C/svg%3E\")";

interface Props {
  card: CardData;
  /** "live": real links (public page). "preview": nothing is clickable, empty fields show samples. */
  mode: "live" | "preview";
  size?: "full" | "compact";
  /** Preview only: also show dimmed buttons for fields not filled in yet. */
  showEmpty?: boolean;
  onSaveContact?: () => void;
  footer?: ReactNode;
  className?: string;
}

export function BusinessCard({ card, mode, size = "full", showEmpty = false, onSaveContact, footer, className }: Props) {
  const t = getTemplate(card.templateId);
  const preview = mode === "preview";
  const compact = size === "compact";
  const actions = cardActions(card).filter((a) => a.href || (preview && showEmpty));

  const btnBase = cn(
    "flex w-full items-center justify-center gap-2.5 border font-semibold transition-transform active:scale-[0.98]",
    compact ? "min-h-10 px-3 text-[13px]" : "min-h-14 px-5 text-base",
  );

  return (
    <div
      className={cn("relative flex flex-col items-center overflow-hidden text-center", compact ? "px-5 py-7" : "px-6 py-10", className)}
      style={{ background: t.background, color: t.text, fontFamily: t.fontFamily }}
    >
      {t.ornament && (
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: ORNAMENT }} />
      )}
      <div className="relative flex w-full flex-col items-center">
        <div
          className={cn("shrink-0 overflow-hidden rounded-full", compact ? "size-24 border-[3px]" : "size-36 border-4")}
          style={{ borderColor: t.ring, boxShadow: `0 0 0 4px color-mix(in oklab, ${t.ring} 22%, transparent)` }}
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
              className={cn("flex size-full items-center justify-center font-bold", compact ? "text-2xl" : "text-4xl")}
              style={{ background: t.buttonBg, color: t.text }}
            >
              {initials(card)}
            </div>
          )}
        </div>

        <h2
          className={cn("mt-5 leading-tight tracking-tight text-balance", compact ? "text-xl" : "text-3xl")}
          style={{ fontWeight: t.headingWeight }}
        >
          {card.fullName || (preview ? "Nama Lengkap" : "")}
        </h2>
        <p className={cn("mt-1 font-semibold", compact ? "text-sm" : "text-lg")} style={{ color: t.ring }}>
          {card.businessName || (preview ? "Nama Bisnis" : "")}
        </p>
        {(card.role || preview) && (
          <p className={cn("mt-0.5", compact ? "text-xs" : "text-sm")} style={{ color: t.muted }}>
            {card.role || "Jabatan"}
          </p>
        )}
        {card.description && (
          <p className={cn("mt-3 max-w-xs text-pretty", compact ? "text-xs" : "text-sm")} style={{ color: t.muted }}>
            {card.description}
          </p>
        )}
        {card.hours && (
          <p
            className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1", compact ? "text-[11px]" : "text-xs")}
            style={{ borderColor: t.buttonBorder, color: t.text }}
          >
            <Clock className="size-3.5 shrink-0" aria-hidden />
            {card.hours}
          </p>
        )}

        <div className={cn("flex w-full flex-col", compact ? "mt-5 gap-2" : "mt-7 gap-3")}>
          {actions.map((a, i) => {
            const Icon = ICONS[a.key];
            const style =
              i === 0
                ? { background: t.primaryBg, color: t.primaryText, borderColor: "transparent", borderRadius: t.radius }
                : { background: t.buttonBg, color: t.buttonText, borderColor: t.buttonBorder, borderRadius: t.radius };
            const content = (
              <>
                <Icon className={compact ? "size-4 shrink-0" : "size-5 shrink-0"} aria-hidden />
                <span>{a.label}</span>
              </>
            );
            return preview || !a.href ? (
              <div key={a.key} className={cn(btnBase, !a.href && "opacity-45")} style={style}>
                {content}
              </div>
            ) : (
              <a key={a.key} href={a.href} target="_blank" rel="noopener noreferrer" className={btnBase} style={style}>
                {content}
              </a>
            );
          })}
          {preview ? (
            <div
              className={btnBase}
              style={{ background: t.buttonBg, color: t.buttonText, borderColor: t.buttonBorder, borderRadius: t.radius }}
            >
              <UserPlus className={compact ? "size-4 shrink-0" : "size-5 shrink-0"} aria-hidden />
              <span>Simpan Kontak</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSaveContact}
              className={cn(btnBase, "cursor-pointer")}
              style={{ background: t.buttonBg, color: t.buttonText, borderColor: t.buttonBorder, borderRadius: t.radius }}
            >
              <UserPlus className="size-5 shrink-0" aria-hidden />
              <span>Simpan Kontak</span>
            </button>
          )}
        </div>
        {footer}
      </div>
    </div>
  );
}
