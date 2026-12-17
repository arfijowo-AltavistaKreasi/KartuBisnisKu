import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Clock,
  Download,
  LogOut,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AuthButtons } from "@/components/AuthButtons";
import { CardEditor } from "@/components/CardEditor";
import { downloadQrPng } from "@/components/CardQr";
import { PaymentDialog } from "@/components/PaymentDialog";
import { ShareStoryButton } from "@/components/ShareStoryButton";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest, postJson } from "@/lib/api";
import { cardUrl } from "@/lib/brand";
import { LINK_TYPES } from "@/lib/cards";
import type { CardData } from "@/lib/cards";
import { myCardsKey, useCardStats, useMyCards } from "@/lib/card-store";
import {
  accountKey,
  signOut,
  useFounderSlotsUsed,
  useIsAdmin,
  useMembership,
  useSessionUser,
} from "@/lib/membership";
import {
  activeTier,
  daysLeft,
  formatDate,
  orderWaUrl,
  planOffer,
  type UpgradeOrderInfo,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { PLAN_DURATION, PLANS, tierAllows, TIER_RULES, type PaidTier } from "@/lib/templates";

const TITLE = "Akun Saya - KartuBisnisKu";
const DESCRIPTION =
  "Lihat paket KartuBisnisKu Anda, masa aktifnya, dan upgrade ke PRO atau SUPER PRO.";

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
const SURFACE =
  "rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]";
const BTN_DARK =
  "h-12 rounded-full bg-black text-sm font-semibold text-white shadow-md transition-all hover:bg-black active:scale-[0.98]";
const BTN_OUTLINE =
  "h-12 rounded-full border border-border/90 bg-white text-sm font-semibold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.98]";

/** A click key from card_analytics as a readable button name. */
function buttonName(key: string): string {
  if (key.startsWith("custom:")) return `${key.slice("custom:".length)} (custom)`;
  return LINK_TYPES[key as keyof typeof LINK_TYPES]?.label ?? key;
}

/** "Sen" or "Sel" for a Jakarta date (YYYY-MM-DD). */
function dayLabel(date: string): string {
  return new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

function AkunPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const user = useSessionUser();
  const membership = useMembership(user?.id);
  const isAdmin = useIsAdmin(user?.id);
  const slots = useFounderSlotsUsed();
  const myCards = useMyCards(user?.id);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [cardToDelete, setCardToDelete] = useState<CardData | null>(null);
  const [deletingCard, setDeletingCard] = useState(false);
  useEffect(() => {
    if (myCards.data && myCards.data.length > 0) {
      if (!selectedSlug || !myCards.data.some((card) => card.slug === selectedSlug)) {
        setSelectedSlug(myCards.data[0]?.slug ?? null);
      }
    } else {
      setSelectedSlug(null);
    }
  }, [myCards.data, selectedSlug]);
  const cards = myCards.data ?? [];
  const selectedCard = cards.find((card) => card.slug === selectedSlug) ?? cards[0] ?? null;
  const [payTier, setPayTier] = useState<PaidTier | null>(null);
  const [bundleForm, setBundleForm] = useState({
    tier: "pro" as PaidTier,
    count: 3,
    name: "",
    phone: "",
    email: "",
  });
  const [bundleSending, setBundleSending] = useState(false);

  const m = membership.data;
  const tier = activeTier(m);
  const paidTier: PaidTier | null = tier === "pro" || tier === "superpro" ? tier : null;
  const stats = useCardStats(user?.id, tier !== "free", selectedCard?.slug);
  const clickRows = Object.entries(stats.data?.clicks ?? {}).sort((a, b) => b[1] - a[1]);
  const daily = stats.data?.daily ?? [];
  const dailyPeak = Math.max(1, ...daily.map((row) => Math.max(row.views, row.qrScans)));
  const weekClicks = daily.reduce((total, row) => total + row.clicks, 0);
  const expired = Boolean(m && m.tier !== "free" && tier === "free");

  async function submitBundle(event: FormEvent) {
    event.preventDefault();
    if (bundleSending) return;
    setBundleSending(true);
    try {
      const result = await postJson<{ order: UpgradeOrderInfo }>("/api/user/bundle", {
        tier: bundleForm.tier,
        count: bundleForm.count,
        name: bundleForm.name,
        phone: bundleForm.phone,
        email: bundleForm.email,
      });
      const url = orderWaUrl(result.order);
      window.open(url, "_blank");
      toast.success(`Order bundling tercatat: ${result.order.idOrder}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Order bundling gagal.");
    } finally {
      setBundleSending(false);
    }
  }

  function openEditor(slug: string) {
    setSelectedSlug(slug);
    setEditingSlug(slug);
    window.setTimeout(() => {
      document.getElementById("edit-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  async function handleDeleteCard() {
    if (!cardToDelete || !user) return;
    setDeletingCard(true);
    try {
      await apiRequest(`/api/user/cards/${encodeURIComponent(cardToDelete.slug)}`, {
        method: "DELETE",
      });
      toast.success("Kartu dihapus.");
      setCardToDelete(null);
      await queryClient.invalidateQueries({ queryKey: myCardsKey(user.id) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus kartu.");
    } finally {
      setDeletingCard(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto grid max-w-xl gap-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          Akun Saya
        </h1>

        {search.error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            <p className="font-semibold text-foreground">Anda belum berhasil masuk.</p>
            {search.error_description && (
              <p className="mt-1 text-muted-foreground">{search.error_description}</p>
            )}
            <p className="mt-1 text-muted-foreground">Coba masuk sekali lagi.</p>
          </div>
        )}

        {!user ? (
          <section className="grid gap-4 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
            <p className="text-sm text-muted-foreground">
              Masuk untuk melihat paket Anda dan upgrade ke PRO atau SUPER PRO. Paket FREE tetap
              bisa dipakai tanpa akun.
            </p>
            <AuthButtons returnTo="/akun" />
          </section>
        ) : (
          <>
            <section className="grid gap-4 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {(user.name || user.email || "K").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {user.name || user.email}
                  </p>
                  {user.name && (
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-muted p-4">
                <p className="text-sm text-muted-foreground">Paket Anda</p>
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
                    Paket {TIER_RULES[m.tier].label} Anda berakhir {formatDate(m.expiresAt)}.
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
                {paidTier && (
                  <Button className={BTN_OUTLINE} onClick={() => setPayTier(paidTier)}>
                    <RefreshCw className="size-4" aria-hidden />
                    Perpanjang Paket
                  </Button>
                )}
                {selectedCard && <ShareStoryButton card={selectedCard} className={BTN_OUTLINE} />}
                <Button
                  type="button"
                  className={BTN_OUTLINE}
                  onClick={() => {
                    document
                      .getElementById("bundle-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  Pesan Paket Bundling
                </Button>
              </div>

              {myCards.data && myCards.data.length > 0 && (
                <div className="grid gap-2">
                  <p className="text-sm font-semibold text-foreground">Kartu Anda</p>
                  {myCards.data.map((card) => (
                    <div key={card.slug} className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSlug(card.slug)}
                        className={`min-w-[140px] flex-1 rounded-xl border px-3 py-2 text-left text-sm transition ${
                          selectedSlug === card.slug
                            ? "border-primary bg-primary/5"
                            : "border-border bg-muted hover:bg-muted"
                        }`}
                      >
                        <span className="block truncate font-medium text-foreground">
                          {card.businessName || card.fullName}
                        </span>
                        <span className="text-xs text-muted-foreground">/{card.slug}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditor(card.slug)}
                        aria-label={`Edit kartu ${card.businessName || card.fullName}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-primary bg-accent px-2.5 text-xs font-semibold text-primary transition hover:bg-accent"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </button>
                      <a
                        href={`/${card.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center px-2 text-xs font-semibold text-primary underline"
                      >
                        Lihat
                      </a>
                      <button
                        type="button"
                        onClick={() => setCardToDelete(card)}
                        aria-label={`Hapus kartu ${card.businessName || card.fullName}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-destructive bg-destructive/10 px-2.5 text-xs font-semibold text-destructive transition hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Hapus
                      </button>
                    </div>
                  ))}
                  <Button asChild variant="outline" className={BTN_OUTLINE}>
                    <Link to="/buat">Buat kartu baru</Link>
                  </Button>
                </div>
              )}
              {myCards.data && myCards.data.length === 0 && !myCards.isLoading && (
                <div className="grid gap-3 rounded-2xl border border-dashed border-border bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    Belum ada kartu. Buat kartu baru untuk mulai.
                  </p>
                  <Button asChild className={BTN_OUTLINE}>
                    <Link to="/buat">Buat kartu baru</Link>
                  </Button>
                </div>
              )}
            </section>

            {/* Pesan Paket Bundling dipindah ke bawah */}

            {myCards.isLoading && (
              <p className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] text-sm text-muted-foreground">
                Memuat kartu Anda...
              </p>
            )}

            {selectedCard && editingSlug === selectedCard.slug && user && (
              <div id="edit-card" className="scroll-mt-4">
                <CardEditor
                  key={selectedCard.slug}
                  card={selectedCard}
                  tier={tier}
                  onSaved={() => {
                    void queryClient.invalidateQueries({ queryKey: myCardsKey(user.id) });
                  }}
                  onUpgrade={() => setPayTier("superpro")}
                />
              </div>
            )}

            {tier === "superpro" && selectedCard && (
              <section className="grid gap-3 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                    QR Evergreen
                  </h2>
                  <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    SUPER PRO
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  QR ini menuju link permanen kartu Anda. Cetak sekali, tetap berlaku walau data
                  kartu berubah.
                </p>
                <p className="break-all rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                  {cardUrl(selectedCard.slug)}?src=qr
                </p>
                <Button
                  className={BTN_DARK}
                  onClick={() => {
                    if (!selectedCard) return;
                    // ?src=qr marks a scan, so the statistics can count it. 1600 px keeps the
                    // printed QR sharp at poster size.
                    downloadQrPng(
                      `${cardUrl(selectedCard.slug)}?src=qr`,
                      `qr-evergreen-${selectedCard.slug}.png`,
                      1600,
                    );
                  }}
                >
                  <Download className="size-4" aria-hidden />
                  Download PNG QR Evergreen
                </Button>
              </section>
            )}

            {tier !== "free" && (
              <section className={cn(SURFACE, "grid gap-3")}>
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground">
                  <BarChart3 className="size-4 shrink-0 text-primary" aria-hidden />
                  Statistik Kartu
                </h2>
                {stats.isError ? (
                  <p className="text-sm text-muted-foreground">Statistik belum bisa dimuat.</p>
                ) : tier === "superpro" ? (
                  <>
                    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[
                        { label: "Kunjungan hari ini", value: stats.data?.viewsToday ?? 0 },
                        { label: "Kunjungan 7 hari", value: stats.data?.viewsWeek ?? 0 },
                        { label: "Scan QR Evergreen", value: stats.data?.qrScans ?? 0 },
                        { label: "Klik WhatsApp", value: stats.data?.clicks["wa"] ?? 0 },
                      ].map((item) => (
                        <div key={item.label} className="rounded-2xl bg-muted px-3 py-2">
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {item.label}
                          </dt>
                          <dd className="text-xl font-extrabold tabular-nums text-primary">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="grid gap-2 rounded-2xl bg-muted p-3">
                      <p className="text-sm font-semibold text-foreground">7 hari terakhir</p>
                      <div
                        className="grid grid-cols-7 gap-1.5"
                        role="img"
                        aria-label={`Kunjungan per hari: ${daily.map((row) => `${dayLabel(row.date)} ${row.views}`).join(", ")}`}
                      >
                        {daily.map((row) => (
                          <div key={row.date} className="grid justify-items-center gap-1">
                            <div className="flex h-24 w-full items-end justify-center gap-0.5">
                              <div
                                className="w-1/2 rounded-t bg-primary"
                                style={{ height: `${Math.round((row.views / dailyPeak) * 100)}%` }}
                              />
                              <div
                                className="w-1/2 rounded-t bg-black/70"
                                style={{
                                  height: `${Math.round((row.qrScans / dailyPeak) * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-semibold text-muted-foreground">
                              {dayLabel(row.date)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-full bg-primary" aria-hidden />
                          Kunjungan
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-full bg-black/70" aria-hidden />
                          Scan QR
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Total kunjungan {stats.data?.viewsTotal ?? 0} &middot; 7 hari:{" "}
                        {stats.data?.viewsWeek ?? 0} kunjungan, {stats.data?.qrScansWeek ?? 0} scan
                        QR, {weekClicks} klik tombol.
                      </p>
                    </div>
                    <div className="grid gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        Klik per tombol (7 hari)
                      </p>
                      {clickRows.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Belum ada klik tercatat.</p>
                      ) : (
                        <ul className="grid gap-1.5">
                          {clickRows.map(([key, count]) => (
                            <li
                              key={key}
                              className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2 text-sm"
                            >
                              <span className="min-w-0 truncate text-foreground">
                                {buttonName(key)}
                              </span>
                              <span className="font-semibold tabular-nums text-foreground">
                                {count}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <dl className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Total Kunjungan", value: stats.data?.viewsTotal ?? 0 },
                      { label: "Klik WhatsApp", value: stats.data?.clicks["wa"] ?? 0 },
                    ].map((item) => (
                      <div key={item.label} className="rounded-2xl bg-muted px-3 py-2">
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
              <section className="grid gap-3 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Upgrade Paket
                </h2>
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
                      <Button className={BTN_DARK} onClick={() => setPayTier(p)}>
                        Upgrade ke {PLANS[p].label}
                      </Button>
                    </div>
                  );
                })}
              </section>
            )}

            <section
              id="bundle-section"
              className="grid gap-3 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]"
            >
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Pesan Paket Bundling
              </h2>
              <form className="grid gap-3" onSubmit={submitBundle}>
                <label className="grid gap-1 text-sm">
                  Paket
                  <select
                    className="rounded-lg border border-input bg-background px-3 py-2"
                    value={bundleForm.tier}
                    onChange={(e) =>
                      setBundleForm((c) => ({ ...c, tier: e.target.value as PaidTier }))
                    }
                  >
                    <option value="pro">PRO</option>
                    <option value="superpro">SUPER PRO</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  Jumlah kartu
                  <select
                    className="rounded-lg border border-input bg-background px-3 py-2"
                    value={bundleForm.count}
                    onChange={(e) =>
                      setBundleForm((c) => ({ ...c, count: Number(e.target.value) }))
                    }
                  >
                    <option value={3}>3 kartu</option>
                    <option value={10}>10 kartu</option>
                  </select>
                </label>
                <input
                  className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Nama"
                  value={bundleForm.name}
                  onChange={(e) => setBundleForm((c) => ({ ...c, name: e.target.value }))}
                />
                <input
                  className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Nomor WhatsApp"
                  value={bundleForm.phone}
                  onChange={(e) => setBundleForm((c) => ({ ...c, phone: e.target.value }))}
                />
                <input
                  className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Email aktif"
                  type="email"
                  value={bundleForm.email}
                  onChange={(e) => setBundleForm((c) => ({ ...c, email: e.target.value }))}
                />
                <Button type="submit" disabled={bundleSending} className={BTN_DARK}>
                  {bundleSending ? "Mengirim..." : "Pesan Paket Bundling"}
                </Button>
              </form>
            </section>

            <section className="grid gap-2">
              {isAdmin.data && (
                <Button asChild className={BTN_OUTLINE}>
                  <Link to="/admin">
                    <ShieldCheck className="size-4" aria-hidden />
                    Halaman Admin
                  </Link>
                </Button>
              )}
              <Button
                variant="ghost"
                className="h-12 rounded-full text-sm font-semibold text-muted-foreground hover:bg-muted"
                onClick={() => {
                  void signOut()
                    .then(async () => {
                      await queryClient.invalidateQueries({ queryKey: accountKey });
                      await router.invalidate();
                      toast.success("Anda sudah keluar.");
                    })
                    .catch(() => toast.error("Belum berhasil keluar. Coba lagi."));
                }}
              >
                <LogOut className="size-4" aria-hidden />
                Keluar
              </Button>
            </section>
          </>
        )}
      </main>
      <Dialog open={!!cardToDelete} onOpenChange={(open) => !open && setCardToDelete(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">Hapus Kartu?</DialogTitle>
            <DialogDescription>
              Yakin ingin menghapus kartu {cardToDelete?.businessName || cardToDelete?.fullName} (/
              {cardToDelete?.slug})? Data kartu dan link-nya tidak bisa dikembalikan.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className={BTN_OUTLINE}
              onClick={() => setCardToDelete(null)}
              disabled={deletingCard}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="h-12 rounded-full bg-destructive text-sm font-semibold text-white shadow-md transition-all hover:bg-destructive active:scale-[0.98] disabled:opacity-60"
              onClick={() => void handleDeleteCard()}
              disabled={deletingCard}
            >
              {deletingCard ? "Menghapus..." : "Ya, Hapus Kartu"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PaymentDialog
        tier={payTier}
        onClose={() => setPayTier(null)}
        returnTo="/akun"
        cardSlug={selectedCard?.slug}
      />
    </div>
  );
}
