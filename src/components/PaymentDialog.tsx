import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { AuthButtons } from "@/components/AuthButtons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";
import {
  membershipKey,
  useFounderSlotsUsed,
  useMembership,
  useSessionUser,
} from "@/lib/membership";
import { PAYMENT_WA_NUMBER, planOffer } from "@/lib/pricing";
import { qrisImage } from "@/lib/qris";
import { PLAN_DURATION, type PaidTier } from "@/lib/templates";

interface Props {
  /** Plan being paid for; null keeps the popup closed. */
  tier: PaidTier | null;
  onClose: () => void;
  returnTo: "/akun" | "/buat";
  onBeforeSignIn?: () => void;
}

export function PaymentDialog({ tier, onClose, returnTo, onBeforeSignIn }: Props) {
  const user = useSessionUser();
  const queryClient = useQueryClient();
  const slots = useFounderSlotsUsed();
  const membership = useMembership(user?.id);

  const offer = tier && slots.data !== undefined ? planOffer(tier, slots.data) : null;
  const qris = offer ? qrisImage(offer.tier, offer.founder) : null;
  const pending = membership.data?.status === "pending";
  const [confirming, setConfirming] = useState(false);

  const onConfirm = async () => {
    if (!offer || !user || confirming) return;
    setConfirming(true);
    try {
      const result = await postJson<{ id_order: string }>("/api/orders", { tier: offer.tier });
      const idOrder = result.id_order;
      const message =
        `Halo, saya sudah transfer.\n` +
        `ID Order: ${idOrder}\n` +
        `Paket: ${offer.name}\n` +
        `Nominal: ${offer.price}\n` +
        `Nama: ${user.name ?? "-"}\n` +
        `Email/Link Kartu: ${user.email ?? "-"}\n` +
        `Kode Promo: PROMO58\n` +
        `Berikut bukti transfer saya:`;
      const waUrl = `https://wa.me/${PAYMENT_WA_NUMBER}?text=${encodeURIComponent(message)}`;
      toast.success("Status kamu: Menunggu Verifikasi", {
        description: "Kirim bukti transfer di WhatsApp ya.",
      });
      await queryClient.invalidateQueries({ queryKey: membershipKey(user.id) });
      window.location.href = waUrl;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Status belum tersimpan. Tekan tombol konfirmasi sekali lagi.",
      );
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Dialog open={tier !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-md overflow-y-auto rounded-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl">Pembayaran Paket</DialogTitle>
          <DialogDescription>Bayar 1x untuk 1 tahun lewat QRIS.</DialogDescription>
        </DialogHeader>

        {slots.isError ? (
          <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
            Harga belum bisa dimuat. Tutup lalu coba lagi.
          </p>
        ) : !offer ? (
          <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">Memuat harga...</p>
        ) : (
          <>
            <dl className="grid gap-2 rounded-xl border-2 border-primary/20 bg-primary/5 p-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Paket</dt>
                <dd className="text-base font-bold text-foreground">{offer.name}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Harga</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-primary">{offer.price}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Masa aktif</dt>
                <dd className="font-semibold text-foreground">{PLAN_DURATION}</dd>
              </div>
              <p className="text-xs font-bold uppercase tracking-wide text-gold-foreground">
                {offer.note}
              </p>
            </dl>

            {!user ? (
              <div className="grid gap-3">
                <p className="text-sm text-muted-foreground">
                  Masuk dulu supaya paketmu tercatat atas nama dan emailmu.
                </p>
                <AuthButtons returnTo={returnTo} {...(onBeforeSignIn ? { onBeforeSignIn } : {})} />
              </div>
            ) : (
              <>
                {pending && (
                  <p className="flex items-start gap-2 rounded-xl bg-gold/20 p-3 text-sm font-medium text-gold-foreground">
                    <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0">
                      Status kamu: Menunggu Verifikasi. Sudah transfer? Tidak perlu bayar lagi.
                    </span>
                  </p>
                )}
                {qris ? (
                  <img
                    src={qris}
                    alt={`QRIS ${offer.name} ${offer.price}, Altavista Kreasi`}
                    width={1765}
                    height={2480}
                    loading="lazy"
                    className="mx-auto h-auto w-full max-w-72 rounded-xl border border-border bg-white"
                  />
                ) : (
                  <p className="rounded-xl border-2 border-dashed border-input p-6 text-center text-sm text-muted-foreground">
                    QRIS untuk paket ini belum tersedia. Hubungi admin lewat WhatsApp.
                  </p>
                )}
                <ol className="grid list-decimal gap-1 pl-5 text-sm text-foreground">
                  <li>Scan QRIS di atas, nominal sudah terkunci.</li>
                  <li>Screenshot bukti transfer.</li>
                  <li>Klik tombol di bawah untuk konfirmasi.</li>
                </ol>
                <div className="grid gap-2">
                  <Button
                    type="button"
                    size="lg"
                    disabled={confirming}
                    className="h-auto min-h-14 whitespace-normal py-3 text-base font-semibold"
                    onClick={onConfirm}
                  >
                    <MessageCircle className="size-5 shrink-0" aria-hidden />
                    {confirming
                      ? "Memproses konfirmasi..."
                      : "Saya Sudah Transfer, Konfirmasi via WA"}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    Admin akan verifikasi max 1x24 jam.
                  </p>
                </div>
              </>
            )}
          </>
        )}
        <Button variant="ghost" size="lg" className="h-12 text-base" onClick={onClose}>
          Nanti Dulu
        </Button>
      </DialogContent>
    </Dialog>
  );
}
