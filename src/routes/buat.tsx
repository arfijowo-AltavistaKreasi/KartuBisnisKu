import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Check, ImagePlus, Lock, Plus, Rocket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { FounderCounter } from "@/components/FounderCounter";
import { PaymentDialog } from "@/components/PaymentDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  applyTierRules,
  DESCRIPTION_MAX,
  EMPTY_CARD,
  LINK_TYPE_ORDER,
  LINK_TYPES,
  publishCard,
  type CardData,
  type LinkType,
  type QrTarget,
} from "@/lib/cards";
import {
  FONTS,
  FREE_PERKS,
  getTemplate,
  PLAN_DURATION,
  PLANS,
  templatesFor,
  tierAllows,
  TIER_ORDER,
  TIER_RULES,
  type CardTemplate,
  type PaidTier,
  type Tier,
} from "@/lib/templates";
import { useFounderSlotsUsed, useMembership, useSessionUser } from "@/lib/membership";
import { activeTier, planOffer } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const TITLE = "Buat Kartu Gratis - KartuBisnisKu";
const DESCRIPTION =
  "Pilih template, isi data bisnismu, dan terbitkan kartu nama digitalmu dalam 2 menit.";

export const Route = createFileRoute("/buat")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuatPage,
});

type TextField = "fullName" | "role" | "businessName" | "hours";

const FIELDS: { key: TextField; label: string; placeholder: string; required?: boolean }[] = [
  { key: "fullName", label: "Nama Profil", placeholder: "Budi Santoso", required: true },
  { key: "role", label: "Jabatan", placeholder: "Pemilik" },
  { key: "businessName", label: "Nama Bisnis (opsional)", placeholder: "Warung Soto Pak Budi" },
  { key: "hours", label: "Jam Buka (opsional)", placeholder: "Setiap hari 08.00 - 21.00" },
];

const QR_TARGETS: { id: QrTarget; label: string }[] = [
  { id: "page", label: "Halaman kartu saya" },
  { id: "wa", label: "WhatsApp" },
  { id: "ig", label: "Instagram" },
];

/** The card being designed survives the trip to the sign-in page. */
const DRAFT_KEY = "kartubisnisku.draft.v1";
const TIER_PERKS: Record<Tier, string> = {
  free: FREE_PERKS,
  pro: PLANS.pro.perks,
  superpro: PLANS.superpro.perks,
};

/** Crops the photo to a square and shrinks it so it fits comfortably in browser storage. */
function resizePhoto(file: File, size = 360, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx?.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Foto tidak bisa dibaca"));
    };
    img.src = url;
  });
}

function TemplateTile({
  t,
  selected,
  onPick,
}: {
  t: CardTemplate;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      aria-label={`Template ${t.name}, paket ${TIER_RULES[t.tier].label}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border-2 bg-card text-left transition-all",
        selected ? "border-primary shadow-card" : "border-border hover:border-primary/40",
      )}
    >
      <span
        className="relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-3"
        style={{ background: t.background }}
      >
        <span
          className="size-6 rounded-full border-2"
          style={{ borderColor: t.ring, background: t.primaryBg }}
        />
        <span className="h-2 w-3/4" style={{ background: t.primaryBg, borderRadius: t.radius }} />
        <span
          className="h-2 w-3/4 border"
          style={{ background: t.buttonBg, borderColor: t.buttonBorder, borderRadius: t.radius }}
        />
        {selected && (
          <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" aria-hidden />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-2 py-2">
        <span className="truncate text-[13px] font-semibold leading-tight text-foreground">
          {t.name}
        </span>
        <span
          className={cn(
            "text-[10px] font-bold leading-tight",
            t.tier === "free" ? "text-primary" : "text-gold-foreground",
          )}
        >
          {TIER_RULES[t.tier].label}
        </span>
      </span>
    </button>
  );
}

const SECTION = "rounded-2xl border border-border bg-card p-4 sm:p-6 lg:col-start-1";
const HEADING = "text-sm font-bold uppercase tracking-wider text-foreground";
const SELECT =
  "h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

function LockedNote({ children }: { children: string }) {
  return (
    <p className="mt-2 flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
      <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

function BuatPage() {
  const navigate = useNavigate();
  const [card, setCard] = useState<CardData>(EMPTY_CARD);
  const [upgradeTier, setUpgradeTier] = useState<PaidTier | null>(null);
  const user = useSessionUser();
  const slots = useFounderSlotsUsed();
  const membership = useMembership(user?.id);
  const myTier = activeTier(membership.data);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(DRAFT_KEY);
      setCard(applyTierRules({ ...EMPTY_CARD, ...(JSON.parse(raw) as Partial<CardData>) }));
    } catch {
      // No usable draft: start from an empty card.
    }
  }, []);
  const saveDraft = () => {
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(card));
    } catch {
      // Too large to keep (many photos): the user re-enters the card after signing in.
    }
  };

  const rules = TIER_RULES[card.tier];
  const template = getTemplate(card.templateId);
  const update = (patch: Partial<CardData>) => setCard((c) => ({ ...c, ...patch }));

  // Switching tier trims the card to what the new tier allows.
  const pickTier = (tier: Tier) =>
    setCard((c) =>
      applyTierRules({ ...c, tier, floatingWa: TIER_RULES[tier].floatingWa || c.floatingWa }),
    );

  const usedTypes = card.links.map((l) => l.type);
  const freeTypes = LINK_TYPE_ORDER.filter((type) => !usedTypes.includes(type));
  const canAddLink = card.links.length < rules.maxLinks && freeTypes.length > 0;

  const setLink = (index: number, patch: Partial<{ type: LinkType; value: string }>) =>
    setCard((c) => ({
      ...c,
      links: c.links.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    }));
  const addLink = () => {
    const type = freeTypes[0];
    if (!type || !canAddLink) return;
    setCard((c) => ({ ...c, links: [...c.links, { type, value: "" }] }));
  };
  const removeLink = (index: number) =>
    setCard((c) => ({ ...c, links: c.links.filter((_, i) => i !== index) }));

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      update({ photo: await resizePhoto(file) });
    } catch {
      toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    }
  };

  const onGallery = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = rules.maxGalleryPhotos - card.gallery.length;
    if (files.length > room) toast.info(`Maksimal ${rules.maxGalleryPhotos} foto.`);
    try {
      const photos = await Promise.all(
        files.slice(0, Math.max(room, 0)).map((f) => resizePhoto(f, 480, 0.78)),
      );
      setCard((c) => ({
        ...c,
        gallery: [...c.gallery, ...photos].slice(0, rules.maxGalleryPhotos),
      }));
    } catch {
      toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!card.fullName.trim()) {
      toast.error("Isi Nama Profil dulu ya.");
      return;
    }
    // Paid tiers can be designed and previewed; publishing needs that plan to be active.
    if (card.tier !== "free" && !tierAllows(myTier, card.tier)) {
      setUpgradeTier(card.tier);
      return;
    }
    const saved = publishCard(card);
    if (!saved.success) {
      toast.error(saved.error || "Kartu gagal disimpan. Coba pakai foto yang lebih kecil.");
      return;
    }

    toast.success("Kartu kamu sudah terbit!");
    void navigate({ to: "/k/$slug", params: { slug: saved.slug } });
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Buat Kartu Bisnismu
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Pilih paket dan template, isi datamu, lalu terbitkan. Preview berubah langsung saat kamu
          mengetik.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
        >
          <section aria-labelledby="pilih-paket" className={SECTION}>
            <h2 id="pilih-paket" className={HEADING}>
              Pilih Paket
            </h2>
            <div className="mt-4">
              <FounderCounter />
            </div>
            <div
              role="radiogroup"
              aria-labelledby="pilih-paket"
              className="mt-3 grid gap-2.5 sm:grid-cols-3"
            >
              {TIER_ORDER.map((tier) => {
                const active = card.tier === tier;
                const offer =
                  tier !== "free" && slots.data !== undefined ? planOffer(tier, slots.data) : null;
                return (
                  <button
                    key={tier}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickTier(tier)}
                    className={cn(
                      "flex min-h-16 flex-col rounded-xl border-2 p-3 text-left transition-colors",
                      active
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-base font-bold tracking-wide text-foreground">
                        {TIER_RULES[tier].label}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-primary">
                        {tier === "free"
                          ? "Gratis"
                          : offer
                            ? `${offer.price} / ${PLAN_DURATION}`
                            : "..."}
                      </span>
                    </span>
                    {offer && (
                      <span className="mt-0.5 text-[11px] font-bold uppercase leading-tight tracking-wide text-gold-foreground">
                        {offer.note}
                      </span>
                    )}
                    <span className="mt-1 text-xs text-muted-foreground">{TIER_PERKS[tier]}</span>
                  </button>
                );
              })}
            </div>
            {card.tier !== "free" && (
              <p className="mt-3 text-sm text-muted-foreground">
                {tierAllows(myTier, card.tier)
                  ? `Paket ${rules.label} kamu aktif. Kartu ini bisa langsung diterbitkan.`
                  : membership.data?.status === "pending"
                    ? "Pembayaranmu sedang Menunggu Verifikasi admin (max 1x24 jam)."
                    : `Kamu bisa mencoba paket ${rules.label} di sini. Bayar 1x untuk 1 tahun saat menerbitkan.`}
              </p>
            )}
          </section>

          <aside
            aria-label="Live Preview Kartu"
            className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-6 lg:row-start-1"
          >
            <p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground">
              <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />
              Live Preview
            </p>
            <div className="mx-auto max-w-sm overflow-hidden rounded-[2rem] border border-border shadow-card">
              <BusinessCard card={card} mode="preview" size="compact" showEmpty />
            </div>
          </aside>

          <section aria-labelledby="pilih-template" className={SECTION}>
            <h2 id="pilih-template" className={HEADING}>
              Pilih Template
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {templatesFor(card.tier).map((t) => (
                <TemplateTile
                  key={t.id}
                  t={t}
                  selected={card.templateId === t.id}
                  onPick={() => update({ templateId: t.id })}
                />
              ))}
            </div>
          </section>

          <section aria-labelledby="data-kartu" className={SECTION}>
            <h2 id="data-kartu" className={HEADING}>
              Data Kartu
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="photo" className="text-sm font-medium">
                  Foto Profil / Logo Usaha
                </Label>
                <label
                  htmlFor="photo"
                  className="grid min-h-16 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border-2 border-dashed border-input bg-muted/40 px-4 py-3 transition-colors hover:border-primary/50"
                >
                  {card.photo ? (
                    <img
                      src={card.photo}
                      alt=""
                      className="size-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                      <Camera className="size-5" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 text-sm">
                    <span className="block font-semibold text-foreground">
                      {card.photo ? "Ganti foto" : "Pilih foto dari galeri"}
                    </span>
                    <span className="block text-muted-foreground">
                      JPG atau PNG, wajah atau logo bisnismu.
                    </span>
                  </span>
                </label>
                <input
                  id="photo"
                  type="file"
                  accept="image/*"
                  onChange={onPhoto}
                  className="sr-only"
                />
              </div>
              {FIELDS.map((f) => (
                <div key={f.key} className="grid gap-1.5">
                  <Label htmlFor={f.key} className="text-sm font-medium">
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                  </Label>
                  <Input
                    id={f.key}
                    value={card[f.key]}
                    onChange={(e) => update({ [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                    autoComplete="off"
                    className="h-12 text-base"
                  />
                </div>
              ))}
              <div className="grid gap-1.5 sm:col-span-2">
                <div className="flex items-baseline justify-between gap-3">
                  <Label htmlFor="description" className="text-sm font-medium">
                    Deskripsi
                  </Label>
                  <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
                    {card.description.length}/{DESCRIPTION_MAX}
                  </span>
                </div>
                <Textarea
                  id="description"
                  value={card.description}
                  onChange={(e) =>
                    update({ description: e.target.value.slice(0, DESCRIPTION_MAX) })
                  }
                  placeholder="Ceritakan bisnismu dalam 1-2 kalimat."
                  maxLength={DESCRIPTION_MAX}
                  rows={3}
                  className="text-base"
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="tombol-link" className={SECTION}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="tombol-link" className={HEADING}>
                Tombol Link
              </h2>
              <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                {card.links.length}/{rules.maxLinks}
              </span>
            </div>
            <ul className="mt-4 grid gap-3">
              {card.links.map((link, i) => {
                const info = LINK_TYPES[link.type];
                return (
                  <li
                    key={link.type}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-border p-3"
                  >
                    <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                      <select
                        aria-label={`Jenis tombol ${i + 1}`}
                        value={link.type}
                        onChange={(e) =>
                          setLink(i, { type: e.target.value as LinkType, value: "" })
                        }
                        className={SELECT}
                      >
                        {LINK_TYPE_ORDER.filter(
                          (type) => type === link.type || !usedTypes.includes(type),
                        ).map((type) => (
                          <option key={type} value={type}>
                            {LINK_TYPES[type].label}
                          </option>
                        ))}
                      </select>
                      {info.field ? (
                        <Input
                          aria-label={info.field}
                          value={link.value}
                          onChange={(e) => setLink(i, { value: e.target.value })}
                          placeholder={info.placeholder ?? ""}
                          {...(info.inputMode ? { inputMode: info.inputMode } : {})}
                          autoComplete="off"
                          className="h-12 text-base"
                        />
                      ) : (
                        <p className="flex min-h-12 items-center text-sm text-muted-foreground">
                          Pelanggan bisa menyimpan kontakmu ke HP.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLink(i)}
                      aria-label={`Hapus tombol ${info.label}`}
                      className="flex size-12 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="size-5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={addLink}
              disabled={!canAddLink}
              className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input text-base font-semibold text-foreground transition-colors hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-5" aria-hidden />
              Tambah Tombol
            </button>
            {card.links.length >= rules.maxLinks && (
              <LockedNote>
                {card.tier === "superpro"
                  ? `Paket ${rules.label} maksimal ${rules.maxLinks} tombol.`
                  : `Paket ${rules.label} maksimal ${rules.maxLinks} tombol. Pilih paket di atasnya untuk menambah.`}
              </LockedNote>
            )}
          </section>

          <section aria-labelledby="tampilan" className={SECTION}>
            <h2 id="tampilan" className={HEADING}>
              Font dan Warna
            </h2>
            <p className="mt-4 text-sm font-medium text-foreground">Font</p>
            <div
              role="radiogroup"
              aria-label="Pilih font"
              className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {rules.fonts.map((id) => {
                const f = FONTS[id];
                const active = card.font === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update({ font: id })}
                    className={cn(
                      "flex min-h-14 flex-col justify-center rounded-xl border-2 px-3 py-2 text-left transition-colors",
                      active
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <span
                      className="truncate text-lg leading-tight text-foreground"
                      style={{ fontFamily: f.family }}
                    >
                      {f.label}
                    </span>
                    <span className="text-xs text-muted-foreground">{f.hint}</span>
                  </button>
                );
              })}
            </div>
            {rules.fonts.length === 1 && (
              <LockedNote>
                Font paket FREE terkunci di Poppins. Paket PRO punya 3 pilihan font.
              </LockedNote>
            )}

            <p className="mt-5 text-sm font-medium text-foreground">Warna tombol</p>
            {rules.customButtonColor ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  type="color"
                  aria-label="Warna tombol"
                  value={card.buttonColor || "#6B0F2A"}
                  onChange={(e) => update({ buttonColor: e.target.value })}
                  className="h-12 w-20 cursor-pointer rounded-md border border-input bg-background p-1"
                />
                <span className="text-sm text-muted-foreground">
                  {card.buttonColor ? card.buttonColor.toUpperCase() : "Mengikuti template"}
                </span>
                {card.buttonColor && (
                  <button
                    type="button"
                    onClick={() => update({ buttonColor: "" })}
                    className="h-12 rounded-md px-3 text-sm font-semibold text-primary hover:bg-muted"
                  >
                    Kembali ke warna template
                  </button>
                )}
              </div>
            ) : (
              <LockedNote>
                Warna tombol paket FREE mengikuti template. Paket PRO bisa ganti warna.
              </LockedNote>
            )}
          </section>

          {card.tier === "superpro" && (
            <section aria-labelledby="fitur-superpro" className={SECTION}>
              <h2 id="fitur-superpro" className={HEADING}>
                Fitur SUPER PRO
              </h2>

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-foreground">
                  {template.galleryTitle ?? "Galeri Foto"}
                </p>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {card.gallery.length}/{rules.maxGalleryPhotos}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {card.gallery.map((src, i) => (
                  <div
                    key={i}
                    className="relative aspect-square overflow-hidden rounded-lg border border-border"
                  >
                    <img
                      src={src}
                      alt={`Foto galeri ${i + 1}`}
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCard((c) => ({ ...c, gallery: c.gallery.filter((_, j) => j !== i) }))
                      }
                      aria-label={`Hapus foto galeri ${i + 1}`}
                      className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-foreground/80 text-background"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  </div>
                ))}
                {card.gallery.length < rules.maxGalleryPhotos && (
                  <label
                    htmlFor="gallery"
                    className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input text-xs font-semibold text-muted-foreground hover:border-primary/50"
                  >
                    <ImagePlus className="size-5" aria-hidden />
                    Tambah
                  </label>
                )}
              </div>
              <input
                id="gallery"
                type="file"
                accept="image/*"
                multiple
                onChange={onGallery}
                className="sr-only"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Maksimal 4 foto: portfolio, menu, atau produk.
              </p>

              {template.promoBanner && (
                <div className="mt-5 grid gap-1.5">
                  <Label htmlFor="promo" className="text-sm font-medium">
                    Banner Promo
                  </Label>
                  <Input
                    id="promo"
                    value={card.promo}
                    onChange={(e) => update({ promo: e.target.value })}
                    placeholder="Diskon 20% setiap Jumat!"
                    maxLength={60}
                    autoComplete="off"
                    className="h-12 text-base"
                  />
                </div>
              )}

              <div className="mt-5 grid gap-1.5">
                <Label htmlFor="qr-target" className="text-sm font-medium">
                  QR Code menuju
                </Label>
                <select
                  id="qr-target"
                  value={card.qrTarget}
                  onChange={(e) => update({ qrTarget: e.target.value as QrTarget })}
                  className={SELECT}
                >
                  {QR_TARGETS.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Untuk WhatsApp atau Instagram, tambahkan dulu tombolnya di Tombol Link. QR bisa
                  di-download di halaman kartu.
                </p>
              </div>

              <label className="mt-5 grid min-h-14 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border px-4 py-3">
                <input
                  type="checkbox"
                  checked={card.floatingWa}
                  onChange={(e) => update({ floatingWa: e.target.checked })}
                  className="size-5 accent-primary"
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold text-foreground">Tombol WA Melayang</span>
                  <span className="block text-muted-foreground">
                    Tampil di pojok kanan bawah kartu, memakai nomor dari tombol Chat WhatsApp.
                  </span>
                </span>
              </label>
            </section>
          )}

          <button
            type="submit"
            className="inline-flex h-16 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground shadow-cta transition-transform hover:bg-primary/90 active:scale-[0.98] lg:col-start-1"
          >
            <Rocket className="size-5" aria-hidden />
            Terbitkan Kartu Saya
          </button>
        </form>
      </main>

      <PaymentDialog
        tier={upgradeTier}
        onClose={() => setUpgradeTier(null)}
        returnTo="/buat"
        onBeforeSignIn={saveDraft}
      />
    </div>
  );
}
