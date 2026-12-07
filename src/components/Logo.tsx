import logoAsset from "@/assets/logo-kartubisnisku.png.asset.json";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src={logoAsset.url}
      alt=""
      aria-hidden
      width={36}
      height={36}
      className={cn("size-9 shrink-0 rounded-[22%]", className)}
    />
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
