import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { formatRupiah } from "@/lib/pricing";
import {
  PLAN_DURATION,
  PLANS,
  PROMO58_ENDS_AT,
  PROMO58_NAME,
  type PaidTier,
} from "@/lib/templates";
import { cn } from "@/lib/utils";

/** Small gold badge that marks the Founder price. */
export function Promo58Badge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md bg-gold px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-gold-foreground",
        className,
      )}
    >
      {PROMO58_NAME}
    </span>
  );
}

/** Normal price crossed out, the PROMO58 badge and the promo price below it. */
export function PlanPrice({ tier }: { tier: PaidTier }) {
  const plan = PLANS[tier];
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-medium text-muted-foreground">Reguler</span>
        <s className="text-sm font-medium text-muted-foreground">
          {formatRupiah(plan.normalPrice)}
        </s>
        <span className="inline-flex shrink-0 items-center rounded-md bg-[#6B0F2A] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
          {PROMO58_NAME}
        </span>
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="text-2xl font-extrabold tabular-nums leading-none text-[#6B0F2A]">
          {formatRupiah(plan.founderPrice)}
        </span>
        <span className="text-sm font-semibold text-muted-foreground">/ {PLAN_DURATION}</span>
      </p>
    </div>
  );
}

interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  over: boolean;
}

function remainingParts(): Remaining {
  const left = Math.max(0, new Date(PROMO58_ENDS_AT).getTime() - Date.now());
  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor((left / 3_600_000) % 24),
    minutes: Math.floor((left / 60_000) % 60),
    seconds: Math.floor((left / 1000) % 60),
    over: left === 0,
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Real-time countdown to the end of PROMO58. Numbers show on first paint, then tick every second. */
export function PromoCountdown({ className }: { className?: string }) {
  // Start from a real value so the page never shows "--" while waiting for the effect.
  const [parts, setParts] = useState<Remaining>(() => remainingParts());

  useEffect(() => {
    setParts(remainingParts());
    const id = window.setInterval(() => setParts(remainingParts()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (parts.over) {
    return (
      <p
        className={cn(
          "min-h-[108px] rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-foreground",
          className,
        )}
      >
        Masa {PROMO58_NAME} sudah berakhir.
      </p>
    );
  }

  const cells = [
    { label: "Hari", value: String(parts.days) },
    { label: "Jam", value: pad(parts.hours) },
    { label: "Menit", value: pad(parts.minutes) },
    { label: "Detik", value: pad(parts.seconds) },
  ];

  return (
    <div
      className={cn(
        "min-h-[108px] rounded-2xl border border-black/[0.06] bg-white p-3 shadow-[0_2px_12px_rgba(0,0,0,0.04)]",
        className,
      )}
    >
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
        <Timer className="size-4 shrink-0 text-primary" aria-hidden />
        {PROMO58_NAME} berakhir dalam
      </p>
      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center" aria-hidden>
        {cells.map((cell) => (
          <div key={cell.label} className="rounded-lg bg-primary/5 px-1 py-1.5">
            <p
              suppressHydrationWarning
              className="text-lg font-extrabold tabular-nums leading-tight text-primary"
            >
              {cell.value}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {cell.label}
            </p>
          </div>
        ))}
      </div>
      <p className="sr-only">
        {PROMO58_NAME} berakhir 28 Februari 2027 pukul 23.59 WIB atau saat kuota 58 terpenuhi.
      </p>
    </div>
  );
}

/**
 * One compact note under a price table: the PROMO58 window, the yearly price and the terms.
 * Kept in a single box so the same fact never repeats on one screen.
 */
export function PromoTerms({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "rounded-2xl border border-border bg-white px-4 py-3 text-xs leading-relaxed text-muted-foreground shadow-[0_2px_12px_rgba(0,0,0,0.04)]",
        className,
      )}
    >
      <span className="block font-semibold text-foreground">
        *Syarat &amp; Ketentuan {PROMO58_NAME} berlaku.
      </span>
      <span className="block">
        {PROMO58_NAME} berakhir 28 Februari 2027 pukul 23.59 WIB atau saat kuota 58 terpenuhi.
      </span>
      <span className="block">
        Harga tahunan, bukan bulanan: bayar 1x untuk masa aktif 1 tahun.
      </span>
    </p>
  );
}
