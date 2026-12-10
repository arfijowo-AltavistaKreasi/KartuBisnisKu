import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** FREE cards are locked once published; editing is a paid feature. */
export function LockedEditDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader className="text-left">
          <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-gold/20 text-gold-foreground">
            <Lock className="size-6" aria-hidden />
          </span>
          <DialogTitle className="text-xl">Mau edit kartu? Upgrade ke PRO dulu yuk.</DialogTitle>
          <DialogDescription>
            Kartu FREE langsung jadi dan terkunci. Dengan PRO, kamu bisa edit data, ganti template,
            dan download QR kartumu kapan saja.
          </DialogDescription>
        </DialogHeader>
        <Button asChild size="lg" className="h-14 text-base font-semibold">
          <Link to="/akun">Upgrade ke PRO</Link>
        </Button>
        <Button variant="ghost" size="lg" className="h-12 text-base" onClick={onClose}>
          Nanti Dulu
        </Button>
      </DialogContent>
    </Dialog>
  );
}
