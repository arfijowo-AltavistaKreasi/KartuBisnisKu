import { Crown } from "lucide-react";
import { useFounderSlotsUsed } from "@/lib/membership";
import { founderSlotsLeft } from "@/lib/pricing";
import { FOUNDER_SLOTS } from "@/lib/templates";

export function FounderCounter() {
  const { data } = useFounderSlotsUsed();
  return (
    <p className="flex items-center gap-2 rounded-xl bg-gold/20 px-4 py-3 text-sm font-bold text-gold-foreground">
      <Crown className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 tabular-nums">
        Sisa Slot Founder: {data === undefined ? "..." : founderSlotsLeft(data)} / {FOUNDER_SLOTS}
      </span>
    </p>
  );
}
