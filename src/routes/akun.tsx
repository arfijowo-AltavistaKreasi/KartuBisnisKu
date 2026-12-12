import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, Clock, Download, Lock, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthButtons } from "@/components/AuthButtons";
import { CardEditor } from "@/components/CardEditor";
import { downloadQrPng } from "@/components/CardQr";
import { FounderCounter } from "@/components/FounderCounter";
import { PaymentDialog } from "@/components/PaymentDialog";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { cardUrl } from "@/lib/brand";
import { myCardKey, useCardStats, useMyCard } from "@/lib/card-store";
import {
  accountKey,
  signOut,
  useFounderSlotsUsed,
  useIsAdmin,
  useMembership,
  useSessionUser,
} from "@/lib/membership";
import { activeTier, daysLeft, formatDate, planOffer } from "@/lib/pricing";
import { PLAN_DURATION, PLANS, tierAllows, TIER_RULES, type PaidTier } from "@/lib/templates";

const TITLE = "Akun Saya - KartuBisnisKu";
const DESCRIPTION =
  "Lihat paket KartuBisnisKu kamu, masa aktifnya, dan upgrade ke PRO atau SUPER PRO.";

export const Route = createFileRoute("/akun")({
  validateSearch: (search: Record<string, unknown>) => {
    const error = search["error"];
    const description = search["error_description"];
    return {
      ...(typeof error === "string" ? { error } : {}),
      ...(typeof description === "string" ? { error_description: description } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AkunPage,
});

const PAID: PaidTier[] = ["pro", "superpro"];

function AkunPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const user = useSessionUser();
  const membership = useMembership(user?.id);
  const isAdmin = useIsAdmin(user?.id);
  const slots = useFounderSlotsUsed();
  const myCard = useMyCard(user?.id);
  const [payTier, setPayTier] = useState<PaidTier | null>(null);

  const m = membership.data;
  const tier = activeTier(m);
  const paidTier: PaidTier | null = tier === "pro" || tier === "superpro" ? tier : null;
  const stats = useCardStats(user?.id, tier === "superpro");
  const expired = Boolean(m && m.tier !== "free" && tier === "free");

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader />
      <main className="mx-auto grid max-w-xl gap-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Akun Saya
        </h1>

        {search.error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            <p className="font-semibold text-foreground">Kamu belum berhasil masuk.</p>
            {search.error_description && (
              <p className="mt-1 text-muted-foreground">{search.error_description}</p>
            )}
            <p className="mt-1 text-muted-foreground">Coba masuk sekali lagi.</p>
          </div>
        )}

        {!user ? (
          <section className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Masuk untuk melihat paketmu dan upgrade ke PRO atau SUPER PRO. Paket FREE tetap bisa
              dipakai tanpa akun.
            </p>
            <AuthButtons returnTo="/akun" />
          </section>
        ) : (
          <>
            <section className="grid gap-4 rounded-2xl border border-border bg-card p-5">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {(user.name || user.email || "K").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-foreground">
                    {user.name || user.email}
                  </p>
                  {user.name && (
                    <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-primary/5 p-4">
                <p className="text-sm text-muted-foreground">Paket kamu</p>
                <p className="text-2xl font-extrabold tracking-wide text-primary">
                  {membership.isLoading ? "..." : TIER_RULES[tier].label}
                  {tier !== "free" && m?.isFounder ? " Founder" : ""}
                </p>
                {tier !== "free" && m?.expiresAt && (
                  <>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      Aktif sampai {formatDate(m.expiresAt)}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Sisa {daysLeft(m.expiresAt)} hari lagi.
                    </p>
                  </>
                )}
                {expired && m?.expiresAt && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Paket {TIER_RULES[m.tier].label} kamu berakhir {formatDate(m.expiresAt)}.
                  </p>
                )}
                {membership.isError && (
                  <p className="mt-1 text-sm text-destructive">
                    Paket belum bisa dimuat. Muat ulang halaman.
                  </p>
                )}
              </div>

              {m?.status === "pending" && m.requestedTier && (
                <p className="flex items-start gap-2 rounded-xl bg-gold/20 p-3 text-sm font-medium text-gold-foreground">
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">
                    Menunggu Verifikasi: paket {PLANS[m.requestedTier].label}. Admin akan verifikasi
                    max 1x24 jam.
                  </span>
                </p>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <Button asChild size="lg" className="h-14 text-base font-semibold">
                  <Link to="/buat">Buat Kartu</Link>
                </Button>
                {paidTier && (
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-14 text-base font-semibold"
                    onClick={() => setPayTier(paidTier)}
                  >
                    <RefreshCw className="size-5" aria-hidden />
                    Perpanjang Paket
                  </Button>
                )}
              </div>
            </section>

            {myCard.isLoading && (
              <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
                Memuat kartu kamu...
              </p>
            )}

            {paidTier && myCard.data && (
              <CardEditor
                card={myCard.data}
                tier={paidTier}
                onSaved={(saved) => queryClient.setQueryData(myCardKey(user.id), saved)}
              />
            )}

            {tier === "free" && myCard.data && (
              <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
                <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                  <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">
                    Kartu paket FREE terkunci setelah terbit dan tidak bisa diedit. Upgrade ke PRO
                    atau SUPER PRO untuk mengubah foto, tombol, dan desain kartu.
                  </span>
                </p>
                <Button asChild variant="outline" size="lg" className="h-12 text-base">
                  <Link to="/k/$slug" params={{ slug: myCard.data.slug }}>
                    Lihat Kartu Saya
                  </Link>
                </Button>
              </section>
            )}

            {paidTier && myCard.data && (
              <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  QR Evergreen
                </h2>
                <p className="text-sm text-muted-foreground">
                  QR ini menuju link permanen kartumu. Cetak sekali, tetap berlaku walau data kartu
                  berubah.
                </p>
                <p className="break-all rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                  {cardUrl(myCard.data.slug)}
                </p>
                <Button
                  size="lg"
                  className="h-12 text-base font-semibold"
                  onClick={() => {
                    if (!myCard.data) return;
                    downloadQrPng(
                      cardUrl(myCard.data.slug),
                      `qr-evergreen-${myCard.data.slug}.png`,
                      1000,
                    );
                  }}
                >
                  <Download className="size-5" aria-hidden />
                  Download PNG QR Evergreen
                </Button>
              </section>
            )}

            {tier === "superpro" && (
              <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground">
                  <BarChart3 className="size-4 shrink-0 text-primary" aria-hidden />
                  Statistik Kartu
                </h2>
                {stats.isError ? (
                  <p className="text-sm text-muted-foreground">Statistik belum bisa dimuat.</p>
                ) : (
                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: "Kunjungan hari ini", value: stats.data?.viewsToday ?? 0 },
                      { label: "Kunjungan 7 hari", value: stats.data?.viewsWeek ?? 0 },
                      { label: "Klik WhatsApp", value: stats.data?.clicks.wa ?? 0 },
                      { label: "Klik Simpan Kontak", value: stats.data?.clicks.contact ?? 0 },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl bg-primary/5 px-3 py-2">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {item.label}
                        </dt>
                        <dd className="text-xl font-extrabold tabular-nums text-primary">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )}

            {tier !== "superpro" && (
              <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Upgrade Paket
                </h2>
                <FounderCounter />
                {PAID.filter((p) => !tierAllows(tier, p)).map((p) => {
                  const offer = slots.data !== undefined ? planOffer(p, slots.data) : null;
                  return (
                    <div key={p} className="grid gap-3 rounded-xl border-2 border-border p-4">
                      <div>
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-base font-bold tracking-wide">
                            {PLANS[p].label}
                          </span>
                          <span className="text-base font-semibold tabular-nums text-primary">
                            {offer ? `${offer.price} / ${PLAN_DURATION}` : "..."}
                          </span>
                        </p>
                        {offer && (
                          <p className="text-[11px] font-bold uppercase tracking-wide text-gold-foreground">
                            {offer.note}
                          </p>
                        )}
                        <p className="mt-1 text-sm text-muted-foreground">{PLANS[p].perks}</p>
                      </div>
                      <Button
                        size="lg"
                        className="h-12 text-base font-semibold"
                        onClick={() => setPayTier(p)}
                      >
                        Upgrade ke {PLANS[p].label}
                      </Button>
                    </div>
                  );
                })}
              </section>
            )}

            <section className="grid gap-2">
              {isAdmin.data && (
                <Button asChild variant="outline" size="lg" className="h-12 text-base">
                  <Link to="/admin">
                    <ShieldCheck className="size-5" aria-hidden />
                    Halaman Admin
                  </Link>
                </Button>
              )}
              <Button
                variant="ghost"
                size="lg"
                className="h-12 text-base"
                onClick={() => {
                  void signOut()
                    .then(async () => {
                      await queryClient.invalidateQueries({ queryKey: accountKey });
                      await router.invalidate();
                      toast.success("Kamu sudah keluar.");
                    })
                    .catch(() => toast.error("Belum berhasil keluar. Coba lagi."));
                }}
              >
                <LogOut className="size-5" aria-hidden />
                Keluar
              </Button>
            </section>
          </>
        )}
      </main>
      <PaymentDialog tier={payTier} onClose={() => setPayTier(null)} returnTo="/akun" />
    </div>
  );
}
