import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Check, Eye, ImagePlus, Lock, Plus, Rocket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AiCopyBlock } from "@/components/AiCopyBlock";
import { AiThemeBuilder } from "@/components/AiThemeBuilder";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { FounderCounter } from "@/components/FounderCounter";
import { PaymentDialog } from "@/components/PaymentDialog";
import { PhotoCropDialog } from "@/components/PhotoCropDialog";
import { PlanPrice, PromoCountdown, PromoTerms } from "@/components/Promo";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/api";
import {
  applyTierRules,
  buildVCard,
  DESCRIPTION_MAX,
  EMPTY_CARD,
  LINK_TYPE_ORDER,
  LINK_TYPES,
  type CardData,
  type LinkType,
  type QrTarget,
} from "@/lib/cards";
import {
  CUSTOM_AI_TEMPLATE_ID,
  FONTS,
  FREE_PERKS,
  getTemplate,
  PLANS,
  templatesFor,
  tierAllows,
  TIER_ORDER,
  TIER_RULES,
  type CardTemplate,
  type PaidTier,
  type Tier,
} from "@/lib/templates";
import { useMembership, useSessionUser } from "@/lib/membership";
import { activeTier } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const TITLE = "Buat Kartu Gratis - KartuBisnisKu";
const DESCRIPTION =
  "Pilih template, isi data bisnismu, dan terbitkan kartu nama digitalmu dalam kurang dari 10 menit.";

export const Route = createFileRoute("/buat")({
  // "Pilih PRO" on the home page lands here with ?tier=pro.
  validateSearch: (search: Record<string, unknown>) => {
    const tier = typeof search["tier"] === "string" ? search["tier"].toLowerCase() : "";
    return TIER_ORDER.includes(tier as Tier) ? { tier: tier as Tier } : {};
  },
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

/** Crops a gallery photo to 3:1 and shrinks it, so a wide photo stays small. */
function resizeWidePhoto(file: File, width = 960, quality = 0.72): Promise<string> {
  const height = Math.round(width / 3);
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const target = 3;
      let sw = img.naturalWidth;
      let sh = Math.round(sw / target);
      if (sh > img.naturalHeight) {
        sh = img.naturalHeight;
        sw = Math.round(sh * target);
      }
      ctx?.drawImage(
        img,
        (img.naturalWidth - sw) / 2,
        (img.naturalHeight - sh) / 2,
        sw,
        sh,
        0,
        0,
        width,
        height,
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

function saveContactFile(card: CardData) {
  const blob = new Blob([buildVCard(card)], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${card.slug || "kontak"}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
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
        className={cn(
          "relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-3 overflow-hidden",
          t.className,
        )}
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

const SECTION =
  "rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] lg:col-start-1";
const HEADING = "text-sm font-bold uppercase tracking-wider text-zinc-900";
const PILL_PRIMARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-60";
const PILL_EMERALD =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60";
const PILL_SECONDARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-zinc-200/90 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 shadow-xs transition-all hover:bg-zinc-50 active:scale-[0.98]";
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
  const search = Route.useSearch();
  const [card, setCard] = useState<CardData>(() =>
    applyTierRules({ ...EMPTY_CARD, tier: search.tier ?? "free" }),
  );
  const [upgradeTier, setUpgradeTier] = useState<PaidTier | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewWide, setPreviewWide] = useState(false);
  const [confirmFree, setConfirmFree] = useState(false);
  const user = useSessionUser();
  const membership = useMembership(user?.id);
  const myTier = activeTier(membership.data);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(DRAFT_KEY);
      setCard(
        applyTierRules({
          ...EMPTY_CARD,
          ...(JSON.parse(raw) as Partial<CardData>),
          ...(search.tier ? { tier: search.tier } : {}),
        }),
      );
    } catch {
      // No usable draft: start from an empty card.
    }
  }, [search.tier]);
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
  const pickTier = (tier: Tier) => setCard((c) => applyTierRules({ ...c, tier }));

  const usedTypes = card.links.map((l) => l.type);
  const customCount = card.links.filter((l) => l.type === "custom").length;
  const fixedCount = card.links.filter((l) => l.type !== "custom").length;
  const freeTypes = LINK_TYPE_ORDER.filter(
    (type) => type !== "custom" && !usedTypes.includes(type),
  );
  const canAddLink =
    fixedCount < rules.maxFixedLinks && card.links.length < rules.maxLinks && freeTypes.length > 0;
  const canAddCustom = card.links.length < rules.maxLinks && customCount < rules.maxCustomLinks;

  const setLink = (
    index: number,
    patch: Partial<{ type: LinkType; value: string; label: string }>,
  ) =>
    setCard((c) => ({
      ...c,
      links: c.links.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    }));
  const addLink = () => {
    const type = freeTypes[0];
    if (!type || !canAddLink) return;
    setCard((c) => ({ ...c, links: [...c.links, { type, value: "" }] }));
  };
  const addCustomLink = () => {
    if (!canAddCustom) return;
    setCard((c) => ({ ...c, links: [...c.links, { type: "custom", value: "", label: "" }] }));
  };
  const removeLink = (index: number) =>
    setCard((c) => ({ ...c, links: c.links.filter((_, i) => i !== index) }));

  // The photo goes through the crop dialog before it becomes the profile picture.
  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImage(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    reader.readAsDataURL(file);
  };

  const onGallery = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = rules.maxGalleryPhotos - card.gallery.length;
    if (files.length > room) toast.info(`Maksimal ${rules.maxGalleryPhotos} foto.`);
    try {
      const photos = await Promise.all(
        files
          .slice(0, Math.max(room, 0))
          .map((f) => (template.wideGallery ? resizeWidePhoto(f) : resizePhoto(f, 480, 0.78))),
      );
      setCard((c) => ({
        ...c,
        gallery: [...c.gallery, ...photos].slice(0, rules.maxGalleryPhotos),
      }));
    } catch {
      toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    }
  };

  // The card is stored in Cloudflare D1, so the link works on any phone.
  const doPublish = async () => {
    setPublishing(true);
    try {
      const saved = await postJson<{ slug: string }>("/api/cards/publish", {
        card,
        createNew: true,
      });
      toast.success("Kartu kamu sudah terbit!");
      void navigate({ to: "/k/$slug", params: { slug: saved.slug } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kartu gagal disimpan. Coba lagi.");
    } finally {
      setPublishing(false);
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
    // A FREE card is locked after publishing, so ask first.
    if (card.tier === "free") {
      setConfirmFree(true);
      return;
    }
    void doPublish();
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 md:pb-16">
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          Buat Kartu Bisnismu
        </h1>
        <p className="mt-1 text-sm text-zinc-500 sm:text-base">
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
              className="mt-3 grid grid-cols-3 gap-1 rounded-full border border-black/[0.06] bg-zinc-100/80 p-1"
            >
              {TIER_ORDER.map((tier) => {
                const active = card.tier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickTier(tier)}
                    className={cn(
                      "min-h-[40px] rounded-full px-2 text-xs font-medium transition-all active:scale-[0.98] sm:text-sm",
                      active
                        ? "bg-white font-semibold text-zinc-900 shadow-sm"
                        : "text-zinc-700 hover:text-zinc-900",
                    )}
                  >
                    {TIER_RULES[tier].label}
                  </button>
                );
              })}
            </div>
            {card.tier === "free" ? (
              <p className="mt-3 text-xs leading-relaxed text-zinc-500">
                <span className="font-semibold text-zinc-900">GRATIS SELAMANYA.</span>{" "}
                {TIER_PERKS.free}
              </p>
            ) : (
              <div className="mt-3 rounded-2xl bg-zinc-50 px-4 py-3">
                <PlanPrice tier={card.tier} />
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  {TIER_PERKS[card.tier]}
                </p>
              </div>
            )}
            <div className="mt-3 grid gap-2">
              <PromoCountdown />
              <PromoTerms />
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
            <div className="mx-auto max-w-sm overflow-hidden rounded-[2rem] border border-black/[0.06] shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <BusinessCard card={card} mode="preview" size="compact" showEmpty />
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className={cn(PILL_SECONDARY, "mx-auto mt-3 w-full max-w-sm")}
            >
              <Eye className="size-4" aria-hidden />
              Preview Kartu
            </button>
          </aside>

          <section aria-labelledby="pilih-template" className={SECTION}>
            <h2 id="pilih-template" className={HEADING}>
              Pilih Template
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {templatesFor(card.tier).length} template tersedia untuk paket {rules.label}.
              AltavistaKreasi menambah desain baru secara berkala untuk semua Tier (FREE, PRO &amp;
              SUPER PRO).
            </p>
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
            <AiThemeBuilder
              className="mt-3"
              tier={myTier}
              businessName={card.businessName || card.fullName}
              theme={card.customTheme}
              selected={card.templateId === CUSTOM_AI_TEMPLATE_ID}
              onApply={(theme) =>
                setCard((current) =>
                  applyTierRules({
                    ...current,
                    tier: "superpro",
                    templateId: CUSTOM_AI_TEMPLATE_ID,
                    customTheme: theme,
                  }),
                )
              }
              onUpgrade={() => setUpgradeTier("superpro")}
            />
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
                      alt="Pratinjau foto profil"
                      width={48}
                      height={48}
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
              <AiCopyBlock
                className="sm:col-span-2"
                tier={card.tier}
                businessName={card.businessName || card.fullName}
                bidangUsaha={card.role}
                onApply={(copy) =>
                  update({
                    description: copy.bio.slice(0, DESCRIPTION_MAX),
                    ...(card.tier === "superpro" && copy.promo
                      ? { promo: copy.promo.slice(0, 60) }
                      : {}),
                  })
                }
              />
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
                          setLink(i, { type: e.target.value as LinkType, value: "", label: "" })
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
                      {link.type === "custom" && (
                        <Input
                          aria-label="Nama tombol custom"
                          value={link.label ?? ""}
                          onChange={(e) => setLink(i, { label: e.target.value })}
                          placeholder="Nama Tombol, mis. Lihat Katalog"
                          maxLength={40}
                          autoComplete="off"
                          className="h-12 text-base"
                        />
                      )}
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
            <button
              type="button"
              onClick={addCustomLink}
              disabled={!canAddCustom}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input text-base font-semibold text-foreground transition-colors hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-5" aria-hidden />
              Tambah Tombol Custom
            </button>
            <p className="mt-2 text-xs text-muted-foreground">
              Tombol custom memakai nama dan link tujuanmu sendiri. Paket FREE tidak bisa memakai
              tombol custom. Paket PRO maksimal {TIER_RULES.pro.maxLinks} tombol, maksimal{" "}
              {TIER_RULES.pro.maxCustomLinks} di antaranya tombol custom. Paket SUPER PRO sampai{" "}
              {TIER_RULES.superpro.maxFixedLinks} tombol tetap +{" "}
              {TIER_RULES.superpro.maxCustomLinks} tombol custom.
            </p>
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
                {`Font paket FREE terkunci di Poppins. Paket PRO punya ${TIER_RULES.pro.fonts.length} pilihan font, SUPER PRO ${TIER_RULES.superpro.fonts.length} pilihan font.`}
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
                Warna tombol paket FREE mengikuti template. Paket PRO dan SUPER PRO bisa ganti
                warna.
              </LockedNote>
            )}
          </section>

          {rules.maxGalleryPhotos > 0 && (
            <section aria-labelledby="galeri" className={SECTION}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="galeri" className={HEADING}>
                  {template.galleryTitle ?? "Galeri Foto"}
                </h2>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {card.gallery.length}/{rules.maxGalleryPhotos}
                </span>
              </div>
              <div
                className={cn(
                  "mt-3 grid gap-2",
                  template.wideGallery ? "grid-cols-1" : "grid-cols-3",
                )}
              >
                {card.gallery.map((src, i) => (
                  <div
                    key={i}
                    className={cn(
                      "relative overflow-hidden rounded-lg border border-border",
                      template.wideGallery ? "aspect-[3/1]" : "aspect-square",
                    )}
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
                    className={cn(
                      "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input text-xs font-semibold text-muted-foreground hover:border-primary/50",
                      template.wideGallery ? "aspect-[3/1]" : "aspect-square",
                    )}
                  >
                    <ImagePlus className="size-5" aria-hidden />
                    Tambah
                  </label>
                )}
              </div>
              <input
                id="gallery"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={onGallery}
                className="sr-only"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {template.wideGallery
                  ? `Maksimal ${rules.maxGalleryPhotos} foto landscape 3:1 (contoh 1200 x 400 px). Format PNG, JPG, JPEG, atau WebP.`
                  : `Maksimal ${rules.maxGalleryPhotos} foto persegi 1:1: portfolio, menu, atau produk. Format PNG, JPG, JPEG, atau WebP.`}
              </p>
            </section>
          )}

          {card.tier === "superpro" && (
            <section aria-labelledby="fitur-superpro" className={SECTION}>
              <h2 id="fitur-superpro" className={HEADING}>
                Fitur SUPER PRO
              </h2>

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
            </section>
          )}

          <section aria-labelledby="syarat" className={SECTION}>
            <h2 id="syarat" className={HEADING}>
              Harga &amp; Syarat Ketentuan
            </h2>
            <Accordion type="single" collapsible className="mt-3">
              <AccordionItem value="tahunan">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  Harga per tahun, bukan per bulan
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  Paket PRO dan SUPER PRO dibayar 1 kali untuk masa aktif 1 tahun (365 hari). Tidak
                  ada tagihan bulanan dan tidak ada perpanjangan otomatis.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="promo58">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  Ketentuan kuota &amp; masa berlaku PROMO58
                </AccordionTrigger>
                <AccordionContent className="grid gap-2 text-sm leading-relaxed text-muted-foreground">
                  <p>
                    PROMO58 berlaku untuk 58 pengguna pertama (Founder) hingga 28 Februari 2027
                    pukul 23.59 WIB, atau sampai kuota 58 terpenuhi, mana yang lebih dulu.
                  </p>
                  <p>
                    Harga promo: PRO Rp 14.900/tahun (normal Rp 29.000) dan SUPER PRO Rp
                    24.900/tahun (normal Rp 49.000). Setelah kuota habis atau masa promo berakhir,
                    harga normal berlaku.
                  </p>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="larangan">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  Aturan &amp; sanksi konten terlarang
                </AccordionTrigger>
                <AccordionContent className="grid gap-2 text-sm leading-relaxed text-muted-foreground">
                  <p>
                    Dilarang mencantumkan link atau konten terlarang: judi online, penipuan,
                    phishing, pornografi, atau aktivitas ilegal lainnya.
                  </p>
                  <p>
                    Akun dan kartu yang melanggar akan diblokir permanen tanpa refund. Kartu yang
                    diblokir tidak bisa dibuka oleh pengunjung.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          <section aria-labelledby="faq-editor" className={SECTION}>
            <h2 id="faq-editor" className={HEADING}>
              Pertanyaan Umum
            </h2>
            <Accordion type="single" collapsible className="mt-4">
              <AccordionItem value="perbandingan-paket">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  Apa perbedaan paket FREE, PRO, dan SUPER PRO di KartuBisnisKu?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  <p className="mb-3">
                    Berikut perbandingan fitur tiap paket agar kamu bisa memilih yang paling sesuai
                    dengan kebutuhan bisnismu.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200">
                          <th className="px-2 py-2 font-semibold text-zinc-900">Fitur</th>
                          <th className="px-2 py-2 font-semibold text-zinc-900">FREE</th>
                          <th className="px-2 py-2 font-semibold text-zinc-900">PRO</th>
                          <th className="px-2 py-2 font-semibold text-zinc-900">SUPER PRO</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">Harga</td>
                          <td className="px-2 py-2">100% Gratis Selamanya</td>
                          <td className="px-2 py-2">Rp 14.900 / tahun (PROMO58)</td>
                          <td className="px-2 py-2">Rp 24.900 / tahun (PROMO58)</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">
                            Template Background
                          </td>
                          <td className="px-2 py-2">3 Template</td>
                          <td className="px-2 py-2">9 Template</td>
                          <td className="px-2 py-2">19 Template</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">
                            Tombol Link Reguler
                          </td>
                          <td className="px-2 py-2">3 Tombol</td>
                          <td className="px-2 py-2">3 Tombol</td>
                          <td className="px-2 py-2">8 Tombol</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">
                            Tombol Link Custom
                          </td>
                          <td className="px-2 py-2">—</td>
                          <td className="px-2 py-2">2 Tombol</td>
                          <td className="px-2 py-2">2 Tombol</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">Pilihan Font</td>
                          <td className="px-2 py-2">1 Font</td>
                          <td className="px-2 py-2">3 Font Pilihan</td>
                          <td className="px-2 py-2">5 Font Pilihan</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">Galeri Foto</td>
                          <td className="px-2 py-2">1 Foto</td>
                          <td className="px-2 py-2">3 Foto</td>
                          <td className="px-2 py-2">6 Foto</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">QR Code Custom</td>
                          <td className="px-2 py-2">—</td>
                          <td className="px-2 py-2">—</td>
                          <td className="px-2 py-2">Tersedia</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-medium text-zinc-900">
                            Watermark KartuBisnisKu
                          </td>
                          <td className="px-2 py-2">Ada Watermark</td>
                          <td className="px-2 py-2">Tanpa Watermark</td>
                          <td className="px-2 py-2">Tanpa Watermark</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="profesi-cocok" className="last:border-b-0">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                  Profesi dan jenis bisnis apa yang paling pas memakai KartuBisnisKu?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  Mulai dari perintis bisnis lokal, freelancer kreatif (fotografer, MUA, desainer),
                  kreator konten media sosial, agen properti &amp; otomotif, hingga praktisi
                  profesional (dokter, pengacara, terapis) bisa memanfaatkan KartuBisnisKu sebagai
                  pusat tautan profil resmi mereka. Karena dikembangkan langsung di Indonesia,
                  seluruh fitur kartu ini dioptimalkan untuk mempercepat interaksi pelanggan lokal
                  melalui WhatsApp, katalog layanan, dan simpan kontak otomatis.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className={cn(PILL_SECONDARY, "hidden w-full md:inline-flex lg:col-start-1")}
          >
            <Eye className="size-4" aria-hidden />
            Preview Kartu Sebelum Terbit
          </button>

          <button
            type="submit"
            disabled={publishing}
            className={cn(
              PILL_EMERALD,
              "hidden min-h-16 w-full text-base md:inline-flex lg:col-start-1",
            )}
          >
            <Rocket className="size-5" aria-hidden />
            {publishing ? "Menerbitkan..." : "Terbitkan Kartu"}
          </button>

          {/* Phones: the two main actions stay reachable while the long form scrolls. */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/70 bg-white/90 px-4 py-3 backdrop-blur-md md:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className={cn(PILL_SECONDARY, "flex-1")}
              >
                <Eye className="size-4" aria-hidden /> Preview
              </button>
              <button
                type="submit"
                disabled={publishing}
                className={cn(PILL_EMERALD, "flex-[1.3]")}
              >
                {publishing ? "Menerbitkan..." : "Terbitkan Kartu"}
              </button>
            </div>
          </div>
        </form>
      </main>

      <PhotoCropDialog
        image={cropImage}
        onClose={() => setCropImage(null)}
        onSave={(photo) => {
          update({ photo });
          setCropImage(null);
        }}
      />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92dvh] max-w-3xl overflow-y-auto rounded-2xl p-4">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">Preview Kartu</DialogTitle>
            <DialogDescription>
              Simulasi kartu final. Cek tombol, foto, dan tata letaknya sebelum terbit.
            </DialogDescription>
          </DialogHeader>
          <div
            role="group"
            aria-label="Lebar pratinjau"
            className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1"
          >
            <button
              type="button"
              aria-pressed={!previewWide}
              onClick={() => setPreviewWide(false)}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold transition-colors",
                !previewWide ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              Tampilan HP
            </button>
            <button
              type="button"
              aria-pressed={previewWide}
              onClick={() => setPreviewWide(true)}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold transition-colors",
                previewWide ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              Tampilan Desktop
            </button>
          </div>
          <div
            className={cn(
              "mx-auto w-full overflow-hidden rounded-[2rem] border border-border shadow-card",
              previewWide ? "max-w-2xl" : "max-w-sm",
            )}
          >
            <BusinessCard card={card} mode="live" onSaveContact={() => saveContactFile(card)} />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmFree} onOpenChange={setConfirmFree}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">Kartu FREE akan terkunci</DialogTitle>
            <DialogDescription>
              Setelah terbit, kartu paket FREE tidak bisa diedit lagi. Kamu hanya bisa mengubahnya
              setelah upgrade ke PRO atau SUPER PRO.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmFree(false);
                void doPublish();
              }}
              disabled={publishing}
              className={cn(PILL_PRIMARY, "w-full")}
            >
              <Rocket className="size-4" aria-hidden />
              Ya, Terbitkan &amp; Kunci Kartu
            </button>
            <button
              type="button"
              onClick={() => setConfirmFree(false)}
              className={cn(PILL_SECONDARY, "w-full")}
            >
              Nanti Dulu
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <PaymentDialog
        tier={upgradeTier}
        onClose={() => setUpgradeTier(null)}
        returnTo="/buat"
        onBeforeSignIn={saveDraft}
      />

      {/* Sits above the sticky phone bar; on desktop it stays in the corner. */}
      <ScrollToTopButton className="bottom-20 right-4 md:bottom-6" />
    </div>
  );
}
