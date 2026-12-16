import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "size-8 shrink-0 rounded-[22%] flex items-center justify-center bg-primary text-gold font-bold text-lg font-serif leading-none sm:size-9 sm:text-xl",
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
      <span className="text-sm sm:text-lg">
        KartuBisnis<span className="text-primary">Ku</span>
      </span>
    </span>
  );
}
