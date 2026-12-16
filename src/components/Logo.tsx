import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "size-7 shrink-0 rounded-[22%] flex items-center justify-center bg-primary text-gold font-bold text-base font-serif leading-none sm:size-8 sm:text-lg md:size-9 md:text-xl",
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
        "inline-flex items-center gap-1.5 font-bold tracking-tight text-foreground sm:gap-2",
        className,
      )}
    >
      <LogoMark />
      <span className="text-xs sm:text-sm md:text-lg">
        KartuBisnis<span className="text-primary">Ku</span>
      </span>
    </span>
  );
}
