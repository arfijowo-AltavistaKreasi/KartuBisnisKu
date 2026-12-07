import { useEffect, useState } from "react";
import { Check, Crown, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PLANS, type CardTemplate, type PlanInfo } from "@/lib/templates";
import { cn } from "@/lib/utils";

interface Props {
  template: CardTemplate | null;
  onClose: () => void;
}

export function UpgradeDialog({ template, onClose }: Props) {
  const [plan, setPlan] = useState<PlanInfo["id"]>("pro");

  useEffect(() => {
    if (template && template.tier !== "free") setPlan(template.tier);
  }, [template]);

  return (
    <Dialog open={template !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader className="text-left">
          <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-gold/20 text-gold-foreground">
            <Crown className="size-5" aria-hidden />
          </div>
          <DialogTitle className="text-xl">Upgrade untuk pakai template ini</DialogTitle>
          <DialogDescription>
            {template ? `Template ${template.name} (${template.palette}) tersedia di paket berbayar.` : ""} Pilih
            paketmu:
          </DialogDescription>
        </DialogHeader>

        <div role="radiogroup" aria-label="Pilih paket" className="grid gap-3">
          {Object.values(PLANS).map((p) => {
            const active = plan === p.id;
            const insufficient = template?.tier === "superpro" && p.id === "pro";
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPlan(p.id)}
                className={cn(
                  "grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors",
                  active ? "border-primary bg-primary/5" : "border-border hover:border-primary/40",
                )}
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-base font-bold tracking-wide">{p.label}</span>
                    <span className="text-base font-semibold text-primary">{p.price}</span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{p.perks}</span>
                  {insufficient && (
                    <span className="mt-1 block text-xs font-medium text-destructive">
                      Template ini butuh paket SUPERPRO.
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {active && <Check className="size-4" aria-hidden />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-2">
          <Button
            size="lg"
            className="h-14 text-base font-semibold"
            onClick={() =>
              toast.info("Pembayaran QRIS segera hadir", {
                description: `Paket ${PLANS[plan].label} ${PLANS[plan].price} belum bisa dibayar dari sini.`,
              })
            }
          >
            <QrCode className="size-5" aria-hidden />
            Upgrade via QRIS
          </Button>
          <Button variant="ghost" size="lg" className="h-12 text-base" onClick={onClose}>
            Nanti Dulu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
