import { useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Check, Lock, Rocket } from "lucide-react";
import { toast } from "sonner";
import { BusinessCard } from "@/components/BusinessCard";
import { SiteHeader } from "@/components/SiteHeader";
import { UpgradeDialog } from "@/components/UpgradeDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_CARD, publishCard, type CardData } from "@/lib/cards";
import { isLocked, PLANS, TEMPLATES, type CardTemplate } from "@/lib/templates";
import { cn } from "@/lib/utils";

const TITLE = "Buat Kartu Gratis - KartuBisnisKu";
const DESCRIPTION = "Pilih template, isi data bisnismu, dan terbitkan kartu nama digitalmu dalam 2 menit.";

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

type TextField = Exclude<keyof CardData, "slug" | "templateId" | "photo" | "description">;

const FIELDS: { key: TextField; label: string; placeholder: string; inputMode?: "tel" | "url"; required?: boolean }[] = [
  { key: "fullName", label: "Nama Lengkap", placeholder: "Budi Santoso", required: true },
  { key: "businessName", label: "Nama Bisnis", placeholder: "Warung Soto Pak Budi", required: true },
  { key: "role", label: "Jabatan", placeholder: "Pemilik" },
  { key: "whatsapp", label: "Nomor WA", placeholder: "0812 3456 7890", inputMode: "tel" },
  { key: "instagram", label: "Username IG", placeholder: "@warungsotobudi" },
  { key: "tiktok", label: "Username TikTok", placeholder: "@warungsotobudi" },
  { key: "shopee", label: "Link Shopee", placeholder: "shopee.co.id/tokokamu", inputMode: "url" },
  { key: "maps", label: "Link Google Maps", placeholder: "maps.app.goo.gl/...", inputMode: "url" },
  { key: "hours", label: "Jam Buka", placeholder: "Setiap hari 08.00 - 21.00" },
];

/** Shrinks the photo so it fits comfortably in browser storage. */
function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 360;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx?.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Foto tidak bisa dibaca"));
    };
    img.src = url;
  });
}

function TemplateTile({ t, selected, onPick }: { t: CardTemplate; selected: boolean; onPick: () => void }) {
  const locked = isLocked(t);
  const plan = t.tier === "free" ? null : PLANS[t.tier];
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={locked ? undefined : selected}
      aria-label={`Template ${t.name}${plan ? `, terkunci, ${plan.label} ${plan.price}` : ", gratis"}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border-2 bg-card text-left transition-all",
        selected ? "border-primary shadow-card" : "border-border hover:border-primary/40",
      )}
    >
      <span
        className="relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-3"
        style={{ background: t.background }}
      >
        <span className="size-6 rounded-full border-2" style={{ borderColor: t.ring, background: t.buttonBg }} />
        <span className="h-2 w-3/4" style={{ background: t.primaryBg, borderRadius: t.radius }} />
        <span
          className="h-2 w-3/4 border"
          style={{ background: t.buttonBg, borderColor: t.buttonBorder, borderRadius: t.radius }}
        />
        {locked && (
          <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-foreground/80 text-background">
            <Lock className="size-3.5" aria-hidden />
          </span>
        )}
        {selected && (
          <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" aria-hidden />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-2 py-2">
        <span className="truncate text-[13px] font-semibold leading-tight text-foreground">{t.name}</span>
        {plan ? (
          <span className="text-[10px] font-bold leading-tight text-gold-foreground">
            {plan.label} <span className="font-semibold">{plan.price}</span>
          </span>
        ) : (
          <span className="text-[10px] font-bold leading-tight text-primary">GRATIS</span>
        )}
      </span>
    </button>
  );
}

function BuatPage() {
  const navigate = useNavigate();
  const [card, setCard] = useState<CardData>(EMPTY_CARD);
  const [upgradeFor, setUpgradeFor] = useState<CardTemplate | null>(null);

  const set = (key: keyof CardData, value: string) => setCard((c) => ({ ...c, [key]: value }));

  const pickTemplate = (t: CardTemplate) => {
    if (isLocked(t)) setUpgradeFor(t);
    else set("templateId", t.id);
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      set("photo", await resizePhoto(file));
    } catch {
      toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!card.fullName.trim() || !card.businessName.trim()) {
      toast.error("Isi Nama Lengkap dan Nama Bisnis dulu ya.");
      return;
    }
    try {
      const saved = publishCard(card);
      toast.success("Kartu kamu sudah terbit!");
      void navigate({ to: "/k/$slug", params: { slug: saved.slug } });
    } catch {
      toast.error("Kartu gagal disimpan. Coba pakai foto yang lebih kecil.");
    }
  };

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Buat Kartu Bisnismu</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Pilih template, isi datamu, lalu terbitkan. Preview berubah langsung saat kamu mengetik.
        </p>

        <form onSubmit={onSubmit} className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <section aria-labelledby="pilih-template" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h2 id="pilih-template" className="text-sm font-bold uppercase tracking-wider text-foreground">
              Pilih Template
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {TEMPLATES.map((t) => (
                <TemplateTile key={t.id} t={t} selected={card.templateId === t.id} onPick={() => pickTemplate(t)} />
              ))}
            </div>
          </section>

          <aside aria-label="Live Preview Kartu" className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground">
              <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />
              Live Preview
            </p>
            <div className="mx-auto max-w-sm overflow-hidden rounded-[2rem] border border-border shadow-card">
              <BusinessCard card={card} mode="preview" size="compact" showEmpty />
            </div>
          </aside>

          <section aria-labelledby="data-kartu" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h2 id="data-kartu" className="text-sm font-bold uppercase tracking-wider text-foreground">
              Data Kartu
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.key} className="grid gap-1.5">
                  <Label htmlFor={f.key} className="text-sm font-medium">
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                  </Label>
                  <Input
                    id={f.key}
                    value={card[f.key]}
                    onChange={(e) => set(f.key, e.target.value)}
                    placeholder={f.placeholder}
                    {...(f.inputMode ? { inputMode: f.inputMode } : {})}
                    autoComplete="off"
                    className="h-12 text-base"
                  />
                </div>
              ))}
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="description" className="text-sm font-medium">
                  Deskripsi Singkat
                </Label>
                <Textarea
                  id="description"
                  value={card.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Ceritakan bisnismu dalam 1-2 kalimat."
                  maxLength={160}
                  rows={3}
                  className="text-base"
                />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="photo" className="text-sm font-medium">
                  Upload Foto Profil
                </Label>
                <label
                  htmlFor="photo"
                  className="grid min-h-16 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border-2 border-dashed border-input bg-muted/40 px-4 py-3 transition-colors hover:border-primary/50"
                >
                  {card.photo ? (
                    <img src={card.photo} alt="" className="size-12 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                      <Camera className="size-5" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 text-sm">
                    <span className="block font-semibold text-foreground">
                      {card.photo ? "Ganti foto" : "Pilih foto dari galeri"}
                    </span>
                    <span className="block text-muted-foreground">JPG atau PNG, wajah atau logo bisnismu.</span>
                  </span>
                </label>
                <input id="photo" type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 inline-flex h-16 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground shadow-cta transition-transform hover:bg-primary/90 active:scale-[0.98]"
            >
              <Rocket className="size-5" aria-hidden />
              Terbitkan Kartu Saya
            </button>
          </section>
        </form>
      </main>

      <UpgradeDialog template={upgradeFor} onClose={() => setUpgradeFor(null)} />
    </div>
  );
}
