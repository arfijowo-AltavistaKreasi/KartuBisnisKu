import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Camera,
  Check,
  Eye,
  ImagePlus,
  Lock,
  Plus,
  Rocket,
  Trash2,
  ArrowLeft,
  ArrowRight as ArrowRightIcon,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "sonner";
import { AiCopyBlock } from "@/components/AiCopyBlock";
import { AiThemeBuilder } from "@/components/AiThemeBuilder";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { PaymentDialog } from "@/components/PaymentDialog";
import { PhotoCropDialog } from "@/components/PhotoCropDialog";
import { downloadQrPng } from "@/components/CardQr";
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
import { Button } from "@/components/ui/button";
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
  normalizeWhatsApp,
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
import { cardUrl } from "@/lib/brand";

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

function validateCardLinks(card: CardData): string | null {
  const urlTypes = new Set(["maps", "shopee", "website", "portfolio", "linkedin", "custom"]);
  for (const link of card.links) {
    const value = link.value.trim();
    if (!value) continue;
    if (link.type === "wa") {
      if (!normalizeWhatsApp(value)) return "Nomor WhatsApp belum valid.";
    } else if (link.type === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Email pada tombol belum valid.";
    } else if (urlTypes.has(link.type)) {
      const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      try {
        new URL(candidate);
      } catch {
        return `Link pada tombol ${LINK_TYPES[link.type].label} belum valid.`;
      }
    } else if (link.type === "custom" && !link.label?.trim()) {
      return "Nama tombol custom wajib diisi.";
    }
    if (link.type === "custom" && !link.label?.trim()) {
      return "Nama tombol custom wajib diisi.";
    }
  }
  return null;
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
  "rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]";
const HEADING = "text-sm font-bold uppercase tracking-wider text-foreground";
const PILL_PRIMARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-black active:scale-[0.98] disabled:opacity-60";
const PILL_EMERALD =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-60";
const PILL_SECONDARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-border/90 bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.98]";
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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [card, setCard] = useState<CardData>(() =>
    applyTierRules({ ...EMPTY_CARD, tier: search.tier ?? "free" }),
  );
  const [upgradeTier, setUpgradeTier] = useState<PaidTier | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [galleryCropImage, setGalleryCropImage] = useState<string | null>(null);
  const [galleryCropQueue, setGalleryCropQueue] = useState<File[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewWide, setPreviewWide] = useState(false);
  const [confirmFree, setConfirmFree] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const user = useSessionUser();
  const membership = useMembership(user?.id);
  const myTier = activeTier(membership.data);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        window.localStorage.removeItem(DRAFT_KEY);
        setCard(
          applyTierRules({
            ...EMPTY_CARD,
            ...(JSON.parse(raw) as Partial<CardData>),
            ...(search.tier ? { tier: search.tier } : {}),
          }),
        );
      }
    } catch {
      // No usable draft: start from an empty card.
    } finally {
      setHydrated(true);
    }
  }, [search.tier]);

  useEffect(() => {
    if (!hydrated) return;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(card));
      } catch {
        // Too large to keep (many photos): the user re-enters the card after refresh.
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [card, hydrated]);
  const saveDraft = () => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(card));
    } catch {
      // Too large to keep (many photos): the user re-enters the card after signing in.
    }
  };

  const rules = TIER_RULES[card.tier];
  const wideGallery = rules.galleryAspectRatio > 1;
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
  const moveLink = (index: number, direction: -1 | 1) =>
    setCard((c) => {
      const target = index + direction;
      if (target < 0 || target >= c.links.length) return c;
      const links = [...c.links];
      [links[index], links[target]] = [links[target]!, links[index]!];
      return { ...c, links };
    });

  const waIndex = card.links.findIndex((l) => l.type === "wa");
  const mapsIndex = card.links.findIndex((l) => l.type === "maps");
  const setWaValue = (v: string) => {
    if (waIndex >= 0) setLink(waIndex, { value: v });
    else setCard((c) => ({ ...c, links: [...c.links, { type: "wa", value: v }] }));
  };
  const setMapsValue = (v: string) => {
    if (mapsIndex >= 0) {
      if (v.trim() === "") removeLink(mapsIndex);
      else setLink(mapsIndex, { value: v });
    } else if (v.trim() !== "") {
      setCard((c) => ({ ...c, links: [...c.links, { type: "maps", value: v }] }));
    }
  };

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

  const onGallery = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = rules.maxGalleryPhotos - card.gallery.length;
    if (files.length > room) toast.info(`Maksimal ${rules.maxGalleryPhotos} foto.`);
    const selected = files.slice(0, Math.max(room, 0));
    if (selected.length === 0) return;
    const reader = new FileReader();
    reader.onload = () =>
      setGalleryCropImage(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    reader.readAsDataURL(selected[0]!);
    setGalleryCropQueue(selected.slice(1));
  };

  // The card is stored in Cloudflare D1, so the link works on any phone.
  const doPublish = async () => {
    setPublishing(true);
    try {
      const saved = await postJson<{ slug: string }>("/api/cards/publish", {
        card,
        createNew: true,
      });
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      setPublishedSlug(saved.slug);
      toast.success("Kartu kamu sudah terbit!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kartu gagal disimpan. Coba lagi.");
    } finally {
      setPublishing(false);
    }
  };

  const handleMainAction = () => {
    if (!card.fullName.trim()) {
      toast.error("Isi Nama Pemilik / Usaha dulu ya.");
      return;
    }
    const linkError = validateCardLinks(card);
    if (linkError) {
      toast.error(linkError);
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

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleMainAction();
  };

  const goNext = () => {
    if (step === 1 && !card.fullName.trim()) {
      toast.error("Isi Nama Pemilik / Usaha dulu ya.");
      return;
    }
    if (step === 2) {
      const linkError = validateCardLinks(card);
      if (linkError) {
        toast.error(linkError);
        return;
      }
    }
    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
  };
  const goPrev = () => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s));

  const mainButtonLabel =
    card.tier === "free" ? "Terbitkan Kartu Gratis" : "Terbitkan & Lanjut Pembayaran QRIS";

  const stepLabels = [
    "Langkah 1: Isi Data Awal",
    "Langkah 2: Isi Data Tambahan",
    "Langkah 3: Desain Kartu",
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Buat Kartu Bisnismu
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Pilih paket dan template, isi datamu, lalu terbitkan. Preview berubah langsung saat kamu
          mengetik.
        </p>

        {/* Step indicator */}
        <nav aria-label="Langkah pembuatan kartu" className="mt-6">
          <ol className="grid grid-cols-3 gap-2">
            {stepLabels.map((label, idx) => {
              const n = idx + 1;
              const active = step === n;
              const done = step > n;
              return (
                <li
                  key={label}
                  className={cn(
                    "rounded-xl border px-2 py-2 text-center text-xs font-semibold sm:text-sm",
                    active
                      ? "border-primary bg-primary text-white"
                      : done
                        ? "border-primary bg-accent text-primary"
                        : "border-border bg-white text-muted-foreground",
                  )}
                >
                  {label}
                </li>
              );
            })}
          </ol>
        </nav>

        <form onSubmit={onSubmit} className="mt-6 grid gap-6">
          {/* Step 1: Isi Data Awal */}
          {step === 1 && (
            <>
              <section aria-labelledby="pilih-paket" className={SECTION}>
                <h2 id="pilih-paket" className={HEADING}>
                  Pilih Paket
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        tier: "free" as Tier,
                        name: "FREE",
                        price: "Rp 0",
                        quota: [
                          "3 Template Background",
                          "3 Tombol Link Reguler",
                          "1 Font",
                          "1 Foto Galeri",
                          "Watermark KartuBisnisKu",
                        ],
                      },
                      {
                        tier: "pro" as Tier,
                        name: "PRO",
                        price: "Rp 14.900/tahun",
                        regular: "Rp 29.000",
                        promo: "Hemat 50% dengan kode PROMO58",
                        quota: [
                          "9 Template Background",
                          "3 Tombol Link Reguler + 2 Tombol Bebas Isi Link Apa Saja",
                          "3 Font Pilihan",
                          "3 Foto Galeri",
                          "Tanpa Watermark KartuBisnisKu",
                        ],
                      },
                      {
                        tier: "superpro" as Tier,
                        name: "SUPER PRO",
                        price: "Rp 24.900/tahun",
                        regular: "Rp 49.000",
                        promo: "Hemat 50% dengan kode PROMO58",
                        quota: [
                          "19 Template Background",
                          "8 Tombol Link Reguler + 2 Tombol Bebas Isi Link Apa Saja",
                          "5 Font Pilihan",
                          "6 Foto Galeri",
                          "QR Code Khusus yang Bisa Diubah Isinya Kapan Saja (QR Evergreen)",
                          "Tanpa Watermark KartuBisnisKu",
                        ],
                      },
                    ] as const
                  ).map((pkg) => {
                    const active = card.tier === pkg.tier;
                    return (
                      <button
                        key={pkg.tier}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickTier(pkg.tier)}
                        className={cn(
                          "flex flex-col gap-2 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.98]",
                          active
                            ? "border-primary bg-accent shadow-card"
                            : "border-border bg-white hover:border-primary",
                        )}
                      >
                        <span className="text-base font-extrabold text-foreground">{pkg.name}</span>
                        {"regular" in pkg && pkg.regular && (
                          <span className="text-xs text-muted-foreground">
                            Reguler <s>{pkg.regular}</s>
                          </span>
                        )}
                        <span className="text-sm font-semibold text-primary">{pkg.price}</span>
                        {"promo" in pkg && pkg.promo && (
                          <span className="text-[11px] font-bold text-gold-foreground">
                            {pkg.promo}
                          </span>
                        )}
                        <ul className="mt-1 grid gap-1 text-xs text-muted-foreground">
                          {pkg.quota.map((q) => (
                            <li key={q} className="flex items-start gap-1.5">
                              <Check
                                className="mt-0.5 size-3.5 shrink-0 text-primary"
                                aria-hidden
                              />
                              <span>{q}</span>
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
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

              <section aria-labelledby="data-usaha" className={SECTION}>
                <h2 id="data-usaha" className={HEADING}>
                  Data Usaha
                </h2>
                <div className="mt-4 grid gap-4">
                  <div className="grid gap-1.5">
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

                  <div className="grid gap-1.5">
                    <Label htmlFor="fullName" className="text-sm font-medium">
                      Nama Pemilik / Usaha <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="fullName"
                      value={card.fullName}
                      onChange={(e) => update({ fullName: e.target.value })}
                      placeholder="Budi Santoso"
                      autoComplete="off"
                      className="h-12 text-base"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="role" className="text-sm font-medium">
                      Pekerjaan / Jenis Usaha
                    </Label>
                    <Input
                      id="role"
                      value={card.role}
                      onChange={(e) => update({ role: e.target.value })}
                      placeholder="Pemilik Warung, Tukang Servis AC"
                      autoComplete="off"
                      className="h-12 text-base"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <Label htmlFor="description" className="text-sm font-medium">
                        Deskripsi Singkat Usaha
                      </Label>
                      <span
                        className="text-xs tabular-nums text-muted-foreground"
                        aria-live="polite"
                      >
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
                    namaProfil={card.fullName}
                    namaBisnis={card.businessName}
                    pekerjaan={card.role}
                    jamBuka={card.hours}
                    deskripsiSaatIni={card.description}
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
            </>
          )}

          {/* Step 2: Isi Data Tambahan */}
          {step === 2 && (
            <section aria-labelledby="kontak-foto" className={SECTION}>
              <h2 id="kontak-foto" className={HEADING}>
                Tombol Kontak &amp; Galeri
              </h2>
              <div className="mt-4 grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="wa" className="text-sm font-medium">
                    Nomor WhatsApp
                  </Label>
                  <Input
                    id="wa"
                    value={waIndex >= 0 ? card.links[waIndex]!.value : ""}
                    onChange={(e) => setWaValue(e.target.value)}
                    placeholder="0812xxx"
                    inputMode="tel"
                    autoComplete="off"
                    className="h-12 text-base"
                  />
                  <p className="text-xs text-muted-foreground">Contoh format: 0812 3456 7890</p>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="maps" className="text-sm font-medium">
                    Link Lokasi Google Maps (opsional)
                  </Label>
                  <Input
                    id="maps"
                    value={mapsIndex >= 0 ? card.links[mapsIndex]!.value : ""}
                    onChange={(e) => setMapsValue(e.target.value)}
                    placeholder="maps.app.goo.gl/..."
                    inputMode="url"
                    autoComplete="off"
                    className="h-12 text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    Cara salin link: buka Google Maps, pilih lokasi usahamu, tekan Bagikan, lalu
                    Salin link.
                  </p>
                </div>

                <Accordion type="single" collapsible className="mt-2">
                  <AccordionItem value="tambahan">
                    <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                      ⚙️ Pengaturan Tambahan (Sosmed, Galeri Foto &amp; Tombol Bebas) — Opsional
                    </AccordionTrigger>
                    <AccordionContent className="grid gap-4 pt-2">
                      {/* Link buttons editor */}
                      <div>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-semibold text-foreground">Tombol Link</p>
                          <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                            {card.links.length}/{rules.maxLinks}
                          </span>
                        </div>
                        <ul className="mt-3 grid gap-3">
                          {card.links
                            .filter((l) => l.type !== "wa" && l.type !== "maps")
                            .map((link, i) => {
                              // map back to original index
                              const realIndex = card.links.indexOf(link);
                              const info = LINK_TYPES[link.type];
                              return (
                                <li
                                  key={`${link.type}-${realIndex}`}
                                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-border p-3"
                                >
                                  <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                                    <select
                                      aria-label={`Jenis tombol ${realIndex + 1}`}
                                      value={link.type}
                                      onChange={(e) =>
                                        setLink(realIndex, {
                                          type: e.target.value as LinkType,
                                          value: "",
                                          label: "",
                                        })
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
                                        onChange={(e) =>
                                          setLink(realIndex, { label: e.target.value })
                                        }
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
                                        onChange={(e) =>
                                          setLink(realIndex, { value: e.target.value })
                                        }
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
                                  <div className="flex shrink-0 flex-col gap-1">
                                    <button
                                      type="button"
                                      onClick={() => moveLink(realIndex, -1)}
                                      disabled={realIndex === 0}
                                      aria-label={`Naikkan tombol ${info.label}`}
                                      className="flex size-10 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35"
                                    >
                                      <ArrowUp className="size-4" aria-hidden />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveLink(realIndex, 1)}
                                      disabled={realIndex === card.links.length - 1}
                                      aria-label={`Turunkan tombol ${info.label}`}
                                      className="flex size-10 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35"
                                    >
                                      <ArrowDown className="size-4" aria-hidden />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeLink(realIndex)}
                                      aria-label={`Hapus tombol ${info.label}`}
                                      className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                                    >
                                      <Trash2 className="size-5" aria-hidden />
                                    </button>
                                  </div>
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
                          Tombol custom memakai nama dan link tujuanmu sendiri. Paket FREE tidak
                          bisa memakai tombol custom. Gunakan tombol ↑ dan ↓ untuk mengatur urutan
                          tombol di kartu.
                        </p>
                      </div>

                      {/* Gallery */}
                      {rules.maxGalleryPhotos > 0 && (
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="text-sm font-semibold text-foreground">
                              {template.galleryTitle ?? "Galeri Foto"}
                            </p>
                            <span className="text-sm tabular-nums text-muted-foreground">
                              {card.gallery.length}/{rules.maxGalleryPhotos}
                            </span>
                          </div>
                          <div
                            className={cn(
                              "mt-3 grid gap-2",
                              wideGallery ? "grid-cols-1" : "grid-cols-3",
                            )}
                          >
                            {card.gallery.map((src, i) => (
                              <div
                                key={i}
                                className={cn(
                                  "relative overflow-hidden rounded-lg border border-border",
                                  wideGallery ? "aspect-[16/9]" : "aspect-square",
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
                                    setCard((c) => ({
                                      ...c,
                                      gallery: c.gallery.filter((_, j) => j !== i),
                                    }))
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
                                  wideGallery ? "aspect-[16/9]" : "aspect-square",
                                )}
                              >
                                <ImagePlus className="size-5" aria-hidden />
                                Tambah
                              </label>
                            )}
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {wideGallery
                              ? "Gunakan foto mendatar (rasio 16:9, misal 1280x720 atau 1920x1080, maks. 5MB) agar tampilan rapi dan tidak terpotong."
                              : "Gunakan foto persegi (rasio 1:1, misal 800x800 atau 1080x1080, maks. 5MB) agar tampilan rapi dan tidak terpotong."}
                          </p>
                          <input
                            id="gallery"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            onChange={onGallery}
                            className="sr-only"
                          />
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </section>
          )}

          {/* Step 3: Desain Kartu */}
          {step === 3 && (
            <>
              <section aria-labelledby="pilih-template" className={SECTION}>
                <h2 id="pilih-template" className={HEADING}>
                  Pilih Template
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {templatesFor(card.tier).length} template tersedia untuk paket {rules.label}.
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
                  pekerjaan={card.role}
                  deskripsiSaatIni={card.description}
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

              <Accordion type="single" collapsible className="mt-2">
                <AccordionItem value="advanced">
                  <AccordionTrigger className="text-left text-base font-semibold text-foreground">
                    🎨 Kustomisasi Tampilan Lanjutan (Font, Warna &amp; QR) — Opsional
                  </AccordionTrigger>
                  <AccordionContent className="grid gap-4 pt-2">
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
                            {card.buttonColor
                              ? card.buttonColor.toUpperCase()
                              : "Mengikuti template"}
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
                          Warna tombol paket FREE mengikuti template. Paket PRO dan SUPER PRO bisa
                          ganti warna.
                        </LockedNote>
                      )}
                    </section>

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
                            Untuk WhatsApp atau Instagram, tambahkan dulu tombolnya di Tombol Link.
                            QR bisa di-download di halaman kartu.
                          </p>
                        </div>
                      </section>
                    )}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </>
          )}
        </form>
      </main>

      {/* Sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          {step === 1 && (
            <>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className={cn(PILL_SECONDARY, "flex-1 text-xs sm:text-sm")}
              >
                <Eye className="size-4" aria-hidden /> Lihat Kartu
              </button>
              <button
                type="button"
                onClick={goNext}
                className={cn(PILL_EMERALD, "flex-[1.3] text-xs sm:text-sm")}
              >
                Lanjut <ArrowRightIcon className="size-4" aria-hidden />
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                className={cn(PILL_SECONDARY, "flex-1 text-xs sm:text-sm")}
              >
                <ArrowLeft className="size-4" aria-hidden /> Kembali
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className={cn(PILL_SECONDARY, "flex-1 text-xs sm:text-sm")}
              >
                <Eye className="size-4" aria-hidden /> Lihat Kartu
              </button>
              <button
                type="button"
                onClick={goNext}
                className={cn(PILL_EMERALD, "flex-[1.3] text-xs sm:text-sm")}
              >
                Lanjut <ArrowRightIcon className="size-4" aria-hidden />
              </button>
            </>
          )}
          {step === 3 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                className={cn(PILL_SECONDARY, "flex-1 text-xs sm:text-sm")}
              >
                <ArrowLeft className="size-4" aria-hidden /> Kembali
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className={cn(PILL_SECONDARY, "flex-1 text-xs sm:text-sm")}
              >
                <Eye className="size-4" aria-hidden /> Lihat Kartu
              </button>
              <button
                type="button"
                onClick={handleMainAction}
                disabled={publishing}
                className={cn(PILL_EMERALD, "flex-[1.3] text-xs sm:text-sm")}
              >
                <Rocket className="size-5" aria-hidden />
                {publishing ? "Menerbitkan..." : mainButtonLabel}
              </button>
            </>
          )}
        </div>
      </div>

      <Dialog open={!!publishedSlug} onOpenChange={(open) => !open && setPublishedSlug(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">Selamat! Kartu Bisnismu Sudah Aktif</DialogTitle>
            <DialogDescription>
              Bagikan link kartumu ke pelanggan. Taruh link di bio WhatsApp atau Instagram.
            </DialogDescription>
          </DialogHeader>
          {publishedSlug && (
            <div className="grid gap-3">
              <p className="break-all rounded-xl bg-muted px-3 py-2 text-sm text-foreground">
                {cardUrl(publishedSlug)}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Button
                  type="button"
                  className="h-11"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(cardUrl(publishedSlug));
                      toast.success("Link disalin.");
                    } catch {
                      toast.error("Gagal menyalin link.");
                    }
                  }}
                >
                  Salin Link
                </Button>
                <Button
                  type="button"
                  className="h-11"
                  onClick={() => {
                    const text = `Lihat kartu bisnis saya: ${cardUrl(publishedSlug)}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
                  }}
                >
                  Bagikan ke WhatsApp
                </Button>
                <Button
                  type="button"
                  className="h-11"
                  onClick={() => downloadQrPng(cardUrl(publishedSlug), `qr-${publishedSlug}.png`)}
                >
                  Download QR Code
                </Button>
              </div>
              <Button asChild variant="outline" className="h-11">
                <a href={`/${publishedSlug}`} target="_blank" rel="noopener noreferrer">
                  Lihat Kartu Saya
                </a>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PhotoCropDialog
        image={cropImage}
        onClose={() => setCropImage(null)}
        onSave={(photo) => {
          update({ photo });
          setCropImage(null);
        }}
      />

      <PhotoCropDialog
        image={galleryCropImage}
        aspectRatio={rules.galleryAspectRatio}
        shape="square"
        onClose={() => {
          setGalleryCropImage(null);
          setGalleryCropQueue([]);
        }}
        onSave={(photo) => {
          setCard((c) => ({
            ...c,
            gallery: [...c.gallery, photo].slice(0, rules.maxGalleryPhotos),
          }));
          setGalleryCropImage(null);
          const next = galleryCropQueue[0];
          if (next) {
            setGalleryCropQueue((q) => q.slice(1));
            const reader = new FileReader();
            reader.onload = () =>
              setGalleryCropImage(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => toast.error("Foto tidak bisa dibaca. Coba foto lain.");
            reader.readAsDataURL(next);
          } else {
            setGalleryCropQueue([]);
          }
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
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className={cn(PILL_SECONDARY, "w-full")}
          >
            Tutup &amp; Lanjut Edit
          </button>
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

      <ScrollToTopButton className="bottom-20 right-4 md:bottom-6" />
    </div>
  );
}
