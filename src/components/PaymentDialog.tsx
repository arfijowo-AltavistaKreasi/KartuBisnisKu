import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Download, MessageCircle } from "lucide-react";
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
import {
  membershipKey,
  requestUpgrade,
  useFounderSlotsUsed,
  useMembership,
  useSessionUser,
} from "@/lib/membership";
import { cardDiscountMultiplier, formatRupiah, orderWaUrl, planOffer } from "@/lib/pricing";
import { qrisImage } from "@/lib/qris";
import { useMyCards } from "@/lib/card-store";
import { PLAN_DURATION, type PaidTier } from "@/lib/templates";

interface Props {
  /** Plan being paid for; null keeps the popup closed. */
  tier: PaidTier | null;
  onClose: () => void;
  returnTo: "/akun" | "/buat";
  onBeforeSignIn?: () => void;
  cardSlug?: string | undefined;
}

export function PaymentDialog({ tier, onClose, returnTo, onBeforeSignIn, cardSlug }: Props) {
  const user = useSessionUser();
  const queryClient = useQueryClient();
  const slots = useFounderSlotsUsed();
  const membership = useMembership(user?.id);
  const myCards = useMyCards(user?.id);
  const now = Date.now();
  const paidCount = (myCards.data ?? []).filter((card) => {
    if (card.tier !== "pro" && card.tier !== "superpro") return false;
    if (!card.expiresAt) return true;
    return new Date(card.expiresAt).getTime() > now;
  }).length;
  const offer = tier && slots.data !== undefined ? planOffer(tier, slots.data) : null;
  const selectedCard = cardSlug
    ? (myCards.data ?? []).find((card) => card.slug === cardSlug)
    : undefined;
  const selectedCardTier =
    selectedCard && (selectedCard.tier === "pro" || selectedCard.tier === "superpro")
      ? selectedCard.expiresAt && new Date(selectedCard.expiresAt).getTime() <= now
        ? "free"
        : selectedCard.tier
      : undefined;
  const position =
    selectedCardTier === "pro" || selectedCardTier === "superpro" ? 1 : paidCount + 1;
  const discountedAmount =
    offer !== null ? Math.round(offer.amount * cardDiscountMultiplier(position)) : null;
  const qris = offer ? qrisImage(offer.tier, offer.founder) : null;
  const pending = membership.data?.status === "pending";
  const [sending, setSending] = useState(false);
  // Remembers which image failed so a broken file never leaves a tall empty box.
  const [failedQr, setFailedQr] = useState<string | null>(null);
  // The tall QRIS image is shown small first so the confirm button stays near the thumb.
  const [zoomed, setZoomed] = useState(false);

  // Reset the zoom and the broken-image flag each time the popup is opened again.
  useEffect(() => {
    if (tier !== null) {
      setZoomed(false);
      setFailedQr(null);
    }
  }, [tier]);

  // The order is saved first; WhatsApp opens with the order ID only after it is stored.
  const onConfirm = () => {
    if (!offer || !user || sending) return;
    setSending(true);
    // Open the tab during the click so the browser does not block it.
    const tab = window.open("about:blank", "_blank");
    requestUpgrade(offer.tier, cardSlug)
      .then(async (order) => {
        if (!order?.idOrder) throw new Error("Order belum tercatat. Coba sekali lagi.");
        const url = orderWaUrl(order);
        if (tab) tab.location.href = url;
        else window.location.href = url;
        toast.success("Order tercatat: Menunggu Verifikasi", {
          description: `ID Order ${order.idOrder}. Kirim bukti transfer di WhatsApp ya.`,
        });
        await queryClient.invalidateQueries({ queryKey: membershipKey(user.id) });
        await queryClient.invalidateQueries({ queryKey: ["founder-slots"] });
      })
      .catch((caught: unknown) => {
        tab?.close();
        toast.error(
          caught instanceof Error
            ? caught.message
            : "Status belum tersimpan. Tekan tombol konfirmasi sekali lagi.",
        );
      })
      .finally(() => setSending(false));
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
                <dd className="text-2xl font-extrabold tabular-nums text-primary">
                  {discountedAmount !== null ? formatRupiah(discountedAmount) : offer.price}
                </dd>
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
                {qris && failedQr !== qris ? (
                  <div className="grid gap-2">
                    <div
                      className={`relative overflow-hidden rounded-xl border border-border bg-white ${
                        zoomed ? "" : "max-h-56"
                      }`}
                    >
                      <img
                        src={qris}
                        alt={`QRIS ${offer.name} ${offer.price}, Altavista Kreasi`}
                        width={1765}
                        height={2480}
                        loading="eager"
                        decoding="async"
                        onError={() => setFailedQr(qris)}
                        className="mx-auto h-auto w-full max-w-80"
                      />
                      {!zoomed && (
                        <button
                          type="button"
                          onClick={() => setZoomed(true)}
                          className="absolute inset-x-0 bottom-0 min-h-11 bg-gradient-to-t from-white via-white/95 to-white/0 pt-6 text-sm font-semibold text-foreground"
                        >
                          Perbesar QRIS
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={qris}
                        download={`qris-${offer.tier}-${offer.price.replace(/\D/g, "")}.jpeg`}
                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-input bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
                      >
                        <Download className="size-4 shrink-0" aria-hidden />
                        Simpan QRIS
                      </a>
                      {zoomed && (
                        <button
                          type="button"
                          onClick={() => setZoomed(false)}
                          className="inline-flex min-h-11 items-center justify-center rounded-full border border-input px-4 text-sm font-semibold text-foreground hover:bg-muted"
                        >
                          Kecilkan
                        </button>
                      )}
                    </div>
                    <p className="text-center text-xs text-muted-foreground">
                      Simpan gambarnya, lalu buka di aplikasi bank atau e-wallet. Bisa juga discan
                      dari HP lain. Nominal sudah terkunci di QR.
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border-2 border-dashed border-input p-6 text-center text-sm text-muted-foreground">
                    QRIS untuk paket ini belum tersedia. Hubungi admin lewat WhatsApp.
                  </p>
                )}
                <ol className="grid list-decimal gap-1 pl-5 text-sm text-foreground">
                  <li>Bayar lewat QRIS di atas, nominal sudah pas.</li>
                  <li>Screenshot bukti transfer.</li>
                  <li>Klik tombol di bawah untuk konfirmasi via WhatsApp.</li>
                </ol>
                <div className="grid gap-2">
                  <Button
                    type="button"
                    size="lg"
                    onClick={onConfirm}
                    disabled={sending}
                    className="h-auto min-h-14 whitespace-normal py-3 text-base font-semibold"
                  >
                    <MessageCircle className="size-5 shrink-0" aria-hidden />
                    {sending ? "Menyimpan order..." : "Saya Sudah Transfer, Konfirmasi via WA"}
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
