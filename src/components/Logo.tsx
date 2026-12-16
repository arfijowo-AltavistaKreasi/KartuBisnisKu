import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "size-9 shrink-0 rounded-[22%] flex items-center justify-center bg-[#6B0F2A] text-[#D4AF37] font-bold text-xl font-serif leading-none",
        className,
      )}
      aria-hidden
    >
      K
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-bold tracking-tight text-foreground",
        className,
      )}
    >
      <LogoMark />
      <span className="text-lg">
        KartuBisnis<span className="text-primary">Ku</span>
      </span>
    </span>
  );
}
