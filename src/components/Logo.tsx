import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.5" fill="#6B0F2A" stroke="#D4AF37" strokeWidth="1.5" />
      <rect x="6" y="9" width="20" height="14" rx="3" fill="#fff" />
      <circle cx="12" cy="16" r="3" fill="#D4AF37" />
      <rect x="17" y="13.5" width="6" height="1.8" rx="0.9" fill="#6B0F2A" />
      <rect x="17" y="16.8" width="4" height="1.8" rx="0.9" fill="#6B0F2A" opacity="0.5" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-bold tracking-tight", className)}>
      <LogoMark />
      <span className="text-lg">
        KartuBisnis<span className="text-gold">Ku</span>
      </span>
    </span>
  );
}
