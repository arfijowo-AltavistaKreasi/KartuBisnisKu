import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Clock, LogOut, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthButtons } from "@/components/AuthButtons";
import { FounderCounter } from "@/components/FounderCounter";
import { PaymentDialog } from "@/components/PaymentDialog";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { useFounderSlotsUsed, useIsAdmin, useMembership, useSessionUser } from "@/lib/membership";
import { activeTier, formatDate, planOffer } from "@/lib/pricing";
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
  const search = Route.useSearch();
  const user = useSessionUser();
  const membership = useMembership(user?.id);
  const isAdmin = useIsAdmin(user?.id);
  const slots = useFounderSlotsUsed();
  const [payTier, setPayTier] = useState<PaidTier | null>(null);

  const m = membership.data;
  const tier = activeTier(m);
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
                {user.image ? (
                  <img src={user.image} alt="" className="size-12 rounded-full object-cover" />
                ) : (
                  <span className="flex size-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                    {(user.name ?? user.email ?? "K").charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-foreground">
                    {user.name ?? user.email ?? "Pengguna"}
                  </p>
                  {user.name && user.email && (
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
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Aktif sampai {formatDate(m.expiresAt)}
                  </p>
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

              <Button asChild size="lg" className="h-14 text-base font-semibold">
                <Link to="/buat">Buat Kartu</Link>
              </Button>
            </section>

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
                variant="outline"
                size="lg"
                className="h-12 text-base"
                onClick={() => {
                  const { error } = lovable.auth.openAccount({ locale: "id" });
                  if (error) toast.error("Halaman kelola akun tidak bisa dibuka.");
                }}
              >
                <Settings className="size-5" aria-hidden />
                Kelola Akun
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="h-12 text-base"
                onClick={() => {
                  void lovable.auth.signOut({ callbackURL: "/" }).then(({ error }) => {
                    if (error) toast.error("Belum berhasil keluar. Coba lagi.");
                    else void router.invalidate();
                  });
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
