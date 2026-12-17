import { useEffect, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Crop,
  Eye,
  ImagePlus,
  Lock,
  Plus,
  History,
  Save,
  Trash2,
} from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { AiCopyBlock } from "@/components/AiCopyBlock";
import { AiThemeBuilder } from "@/components/AiThemeBuilder";
import { PhotoCropDialog } from "@/components/PhotoCropDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, postJson } from "@/lib/api";
import { prettySlug } from "@/lib/slugs";
import {
  applyTierRules,
  DESCRIPTION_MAX,
  LINK_TYPE_ORDER,
  LINK_TYPES,
  type CardData,
  type LinkType,
} from "@/lib/cards";
import {
  CUSTOM_AI_TEMPLATE_ID,
  FONTS,
  getTemplate,
  templatesFor,
  TIER_RULES,
  type CardTemplate,
  type Tier,
} from "@/lib/templates";
import { cn } from "@/lib/utils";

const SELECT =
  "h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

interface Props {
  card: CardData;
  tier: Tier;
  onSaved: (card: CardData) => void;
  /** Opens the SUPER PRO upgrade; used by the locked AI theme card. */
  onUpgrade?: () => void;
}

/** A template tile: the card colours, the tier label and a check when it is chosen. */
export function TemplateTile({
  template,
  selected,
  locked = false,
  onPick,
}: {
  template: CardTemplate;
  selected?: boolean;
  locked?: boolean;
  onPick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={locked || !onPick}
      aria-pressed={selected}
      aria-label={`Template ${template.name}, paket ${TIER_RULES[template.tier].label}${locked ? ", terkunci" : ""}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all active:scale-[0.98]",
        selected ? "border-border ring-2 ring-ring" : "border-black/[0.06]",
        locked ? "cursor-not-allowed" : "hover:border-border",
      )}
    >
      <span
        className={cn(
          "relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-3 overflow-hidden",
          template.className,
        )}
        style={{ background: template.background }}
      >
        {template.backgroundImage && (
          <>
            {template.photoCard && template.photoFit === "contain" && (
              <img
                src={template.backgroundImageThumb ?? template.backgroundImage}
                alt=""
                aria-hidden
                width={360}
                height={666}
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 size-full scale-[1.15] object-cover object-center blur-[14px]"
              />
            )}
            <img
              src={template.backgroundImageThumb ?? template.backgroundImage}
              alt=""
              aria-hidden
              width={360}
              height={666}
              loading="lazy"
              decoding="async"
              className={cn(
                "pointer-events-none absolute inset-0 size-full object-center",
                template.photoCard && template.photoFit === "contain"
                  ? "object-contain [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]"
                  : "object-cover",
              )}
            />
          </>
        )}
        {template.overlay && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: template.overlay }}
          />
        )}
        <span className="relative z-[1] flex flex-col items-center gap-1">
          <span
            className="size-6 rounded-full border-2"
            style={{ borderColor: template.ring, background: template.primaryBg }}
          />
          <span
            className="h-2 w-3/4"
            style={{ background: template.primaryBg, borderRadius: template.radius }}
          />
          <span
            className="h-2 w-3/4 border"
            style={{
              background: template.buttonBg,
              borderColor: template.buttonBorder,
              borderRadius: template.radius,
            }}
          />
        </span>
        {selected && (
          <span className="absolute right-1.5 top-1.5 z-[2] flex size-6 items-center justify-center rounded-full bg-black text-white">
            <Check className="size-3.5" aria-hidden />
          </span>
        )}
        {locked && (
          <span className="absolute inset-0 z-[2] flex items-center justify-center bg-white/60">
            <Lock className="size-5 text-foreground" aria-hidden />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
        <span className="truncate text-sm font-semibold leading-tight text-foreground">
          {template.name}
        </span>
        <span className="text-[10px] font-bold uppercase leading-tight text-muted-foreground">
          {TIER_RULES[template.tier].label}
        </span>
      </span>
    </button>
  );
}

/** Edit form of a paid card: data, photo crop and buttons (including custom ones). */
export function CardEditor({ card: initial, tier, onSaved, onUpgrade }: Props) {
  const [card, setCard] = useState<CardData>(() => applyTierRules({ ...initial, tier }));
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [galleryCropImage, setGalleryCropImage] = useState<string | null>(null);
  const [galleryCropQueue, setGalleryCropQueue] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [slugInput, setSlugInput] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{
    used: number;
    limit: number;
    locked: boolean;
    nextAvailableAt: string | null;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const canVersion = tier === "pro" || tier === "superpro";
  const [versions, setVersions] = useState<{ id: string; createdAt: string; label: string }[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const fetchVersions = async () => {
    if (!canVersion) return;
    setLoadingVersions(true);
    try {
      const data = await apiRequest<{
        versions: { id: string; createdAt: string; label: string }[];
      }>(`/api/user/card-versions?slug=${encodeURIComponent(initial.slug)}`);
      setVersions(data.versions ?? []);
    } catch {
      setVersions([]);
    } finally {
      setLoadingVersions(false);
    }
  };

  useEffect(() => {
    void fetchVersions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.slug, canVersion]);

  useEffect(() => {
    setCard(applyTierRules({ ...initial, tier }));
    setSlugInput(initial.slug);
    setSlugTouched(false);
  }, [initial, tier]);

  useEffect(() => {
    let active = true;
    apiRequest<{
      used: number;
      limit: number;
      locked: boolean;
      nextAvailableAt: string | null;
    }>("/api/user/slug-status")
      .then((data) => {
        if (active) setSlugStatus(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const rules = TIER_RULES[tier];
  const update = (patch: Partial<CardData>) =>
    setCard((current) => applyTierRules({ ...current, ...patch, tier }));

  const usedTypes = card.links.map((link) => link.type);
  const customCount = card.links.filter((link) => link.type === "custom").length;
  const fixedCount = card.links.filter((link) => link.type !== "custom").length;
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
    setCard((current) => ({
      ...current,
      links: current.links.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    }));

  const addLink = () => {
    const type = freeTypes[0];
    if (!type || !canAddLink) return;
    setCard((current) => ({ ...current, links: [...current.links, { type, value: "" }] }));
  };

  const addCustomLink = () => {
    if (!canAddCustom) return;
    setCard((current) => ({
      ...current,
      links: [...current.links, { type: "custom", value: "", label: "" }],
    }));
  };

  const removeLink = (index: number) =>
    setCard((current) => ({ ...current, links: current.links.filter((_, i) => i !== index) }));

  const moveLink = (index: number, direction: -1 | 1) =>
    setCard((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.links.length) return current;
      const links = [...current.links];
      [links[index], links[target]] = [links[target]!, links[index]!];
      return { ...current, links };
    });

  const onGallery = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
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

  const onPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImage(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    reader.readAsDataURL(file);
  };

  const template = getTemplate(card.templateId);
  const galleryTitle = template.galleryTitle ?? "Galeri Foto";

  const save = async () => {
    if (!card.fullName.trim()) {
      toast.error("Isi Nama Profil dulu ya.");
      return;
    }
    setSaving(true);
    try {
      const payload = applyTierRules({ ...card, tier });
      await postJson("/api/user/card", {
        card: payload,
        slug: card.slug,
        newSlug: slugInput,
      });
      onSaved(payload);
      void fetchVersions();
      toast.success("Perubahan kartu tersimpan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kartu gagal disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const restoreVersion = async (versionId: string) => {
    setRestoringId(versionId);
    try {
      await postJson("/api/user/card-versions", { slug: card.slug, versionId });
      const updated = await apiRequest<{ card: CardData }>(
        `/api/cards/${encodeURIComponent(card.slug)}`,
      );
      onSaved(updated.card);
      void fetchVersions();
      toast.success("Versi lama dipulihkan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memulihkan versi.");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <section className="grid gap-5 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Edit Kartu</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Perubahan langsung berlaku di link kartu Anda setelah disimpan.
        </p>
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-bold uppercase tracking-wider text-foreground">
            Ganti Desain Template
          </p>
          <span className="text-xs font-semibold text-muted-foreground">
            {templatesFor(tier).length} template
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Pilih desain lain, lalu tekan Simpan Perubahan. Link kartu Anda tidak berubah.
        </p>
        <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 snap-x">
          {templatesFor(tier).map((template) => (
            <div key={template.id} className="w-32 shrink-0 snap-start sm:w-36">
              <TemplateTile
                template={template}
                selected={card.templateId === template.id}
                onPick={() => update({ templateId: template.id })}
              />
            </div>
          ))}
        </div>
        <AiThemeBuilder
          className="pt-1"
          tier={tier}
          businessName={card.businessName || card.fullName}
          pekerjaan={card.role}
          deskripsiSaatIni={card.description}
          theme={card.customTheme}
          selected={card.templateId === CUSTOM_AI_TEMPLATE_ID}
          onApply={(theme) => update({ templateId: CUSTOM_AI_TEMPLATE_ID, customTheme: theme })}
          onUpgrade={() => onUpgrade?.()}
        />
      </div>

      <div className="grid gap-2">
        <Label className="text-sm font-medium">Foto Profil / Logo</Label>
        <div className="flex flex-wrap items-center gap-2">
          {card.photo ? (
            <img
              src={card.photo}
              alt="Foto profil kartu"
              width={56}
              height={56}
              className="size-14 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <Camera className="size-5" aria-hidden />
            </span>
          )}
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-input px-3 text-sm font-semibold text-foreground hover:border-primary/50">
            <Camera className="size-4" aria-hidden />
            {card.photo ? "Ganti foto" : "Pilih foto"}
            <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
          </label>
          {card.photo && (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setCropImage(card.photo)}
            >
              <Crop className="size-4" aria-hidden />
              Atur ulang foto
            </Button>
          )}
        </div>
      </div>

      {rules.maxGalleryPhotos > 0 && (
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label className="text-sm font-medium">{galleryTitle}</Label>
            <span className="text-sm tabular-nums text-muted-foreground">
              {card.gallery.length}/{rules.maxGalleryPhotos}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {card.gallery.map((src, i) => (
              <div
                key={i}
                className="relative aspect-square overflow-hidden rounded-xl border border-border"
              >
                <img
                  src={src}
                  alt={`Foto galeri ${i + 1}`}
                  width={240}
                  height={240}
                  loading="lazy"
                  decoding="async"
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
                htmlFor="edit-gallery"
                className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input text-xs font-semibold text-muted-foreground hover:border-primary/50"
              >
                <ImagePlus className="size-5" aria-hidden />
                Tambah
              </label>
            )}
          </div>
          <input
            id="edit-gallery"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            onChange={onGallery}
            className="sr-only"
          />
          <p className="text-xs text-muted-foreground">
            Gunakan foto persegi (rasio 1:1) agar tampilan galeri rapi dan tidak terpotong.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="edit-name" className="text-sm font-medium">
            Nama Profil
          </Label>
          <Input
            id="edit-name"
            value={card.fullName}
            onChange={(event) => {
              const value = event.target.value;
              update({ fullName: value });
              if (!slugTouched) setSlugInput(prettySlug(value || card.businessName));
            }}
            maxLength={80}
            className="h-12 text-base"
            disabled={slugStatus?.locked}
          />
          {slugStatus && (
            <p className="text-xs text-muted-foreground">
              Sisa kesempatan ubah nama &amp; link: {slugStatus.limit - slugStatus.used} dari{" "}
              {slugStatus.limit} kali (dalam 30 hari).
            </p>
          )}
          {slugStatus?.locked && slugStatus.nextAvailableAt && (
            <p className="text-xs text-destructive">
              Batas perubahan nama &amp; link (3x dalam 30 hari) telah tercapai. Anda bisa
              mengubahnya lagi pada{" "}
              {new Date(slugStatus.nextAvailableAt).toLocaleDateString("id-ID")}.
            </p>
          )}
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="edit-slug" className="text-sm font-medium">
            Link Kartu Saya
          </Label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">kartubisnisku.my.id/</span>
            <Input
              id="edit-slug"
              value={slugInput}
              onChange={(event) => {
                setSlugInput(event.target.value);
                setSlugTouched(true);
              }}
              maxLength={60}
              className="h-12 text-base"
              disabled={slugStatus?.locked}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="edit-business" className="text-sm font-medium">
            Nama Bisnis
          </Label>
          <Input
            id="edit-business"
            value={card.businessName}
            onChange={(event) => {
              const value = event.target.value;
              update({ businessName: value });
              if (!slugTouched) setSlugInput(prettySlug(value || card.fullName));
            }}
            maxLength={80}
            className="h-12 text-base"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="edit-role" className="text-sm font-medium">
            Jabatan
          </Label>
          <Input
            id="edit-role"
            value={card.role}
            onChange={(event) => update({ role: event.target.value })}
            maxLength={80}
            className="h-12 text-base"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="edit-hours" className="text-sm font-medium">
            Jam Buka
          </Label>
          <Input
            id="edit-hours"
            value={card.hours}
            onChange={(event) => update({ hours: event.target.value })}
            maxLength={80}
            className="h-12 text-base"
          />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="edit-description" className="text-sm font-medium">
            Deskripsi
          </Label>
          <Textarea
            id="edit-description"
            value={card.description}
            onChange={(event) =>
              update({ description: event.target.value.slice(0, DESCRIPTION_MAX) })
            }
            maxLength={DESCRIPTION_MAX}
            rows={3}
            className="text-base"
          />
        </div>
        <AiCopyBlock
          className="sm:col-span-2"
          tier={tier}
          namaProfil={card.fullName}
          namaBisnis={card.businessName}
          pekerjaan={card.role}
          jamBuka={card.hours}
          deskripsiSaatIni={card.description}
          onApply={(copy) =>
            update({
              description: copy.bio.slice(0, DESCRIPTION_MAX),
              ...(tier === "superpro" && copy.promo ? { promo: copy.promo.slice(0, 60) } : {}),
            })
          }
        />
      </div>

      <div className="grid gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-foreground">Font</p>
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
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-foreground">Warna tombol</p>
          {rules.customButtonColor ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <input
                type="color"
                aria-label="Warna tombol"
                value={card.buttonColor || "#800020"}
                onChange={(event) => update({ buttonColor: event.target.value })}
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
            <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
              Warna tombol paket FREE mengikuti template. Paket PRO dan SUPER PRO bisa ganti warna.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-bold uppercase tracking-wider text-foreground">Tombol Link</p>
          <span className="text-sm tabular-nums text-muted-foreground">
            {card.links.length}/{rules.maxLinks}
          </span>
        </div>
        <ul className="grid gap-2">
          {card.links.map((link, index) => {
            const info = LINK_TYPES[link.type];
            return (
              <li
                key={`${link.type}-${index}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-border p-2.5"
              >
                <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <select
                    aria-label={`Jenis tombol ${index + 1}`}
                    value={link.type}
                    onChange={(event) =>
                      setLink(index, {
                        type: event.target.value as LinkType,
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
                      onChange={(event) => setLink(index, { label: event.target.value })}
                      placeholder="Nama Tombol"
                      maxLength={40}
                      className="h-12 text-base"
                    />
                  )}
                  {info.field ? (
                    <Input
                      aria-label={info.field}
                      value={link.value}
                      onChange={(event) => setLink(index, { value: event.target.value })}
                      placeholder={info.placeholder ?? ""}
                      inputMode={info.inputMode}
                      autoComplete="off"
                      className="h-12 text-base"
                    />
                  ) : (
                    <p className="flex min-h-12 items-center text-sm text-muted-foreground">
                      Pelanggan bisa menyimpan kontak Anda ke HP.
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => moveLink(index, -1)}
                    disabled={index === 0}
                    aria-label={`Naikkan tombol ${info.label}`}
                    className="flex size-10 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLink(index, 1)}
                    disabled={index === card.links.length - 1}
                    aria-label={`Turunkan tombol ${info.label}`}
                    className="flex size-10 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLink(index)}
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
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={addLink}
            disabled={!canAddLink}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input text-sm font-semibold text-foreground hover:border-primary/50 disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            Tambah Tombol
          </button>
          <button
            type="button"
            onClick={addCustomLink}
            disabled={!canAddCustom}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input text-sm font-semibold text-foreground hover:border-primary/50 disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            Tambah Tombol Custom
          </button>
        </div>
      </div>

      {canVersion && (
        <div className="grid gap-2 rounded-2xl border border-border p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <History className="size-4" aria-hidden />
            Riwayat versi
          </p>
          <p className="text-xs text-muted-foreground">
            Pulihkan tampilan kartu sebelumnya jika perubahan terakhir tidak sesuai.
          </p>
          {loadingVersions ? (
            <p className="text-xs text-muted-foreground">Memuat riwayat...</p>
          ) : versions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Belum ada riwayat versi.</p>
          ) : (
            <ul className="grid gap-2">
              {versions.map((version) => (
                <li
                  key={version.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2"
                >
                  <span className="min-w-0 text-xs text-foreground">
                    {version.label} · {new Date(version.createdAt).toLocaleString("id-ID")}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={restoringId === version.id}
                    onClick={() => void restoreVersion(version.id)}
                  >
                    {restoringId === version.id ? "Memulihkan..." : "Pulihkan"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-14 text-base font-semibold"
          onClick={() => setPreviewOpen(true)}
        >
          <Eye className="size-5" aria-hidden /> Preview Kartu
        </Button>
        <Button
          type="button"
          size="lg"
          className="h-14 text-base font-semibold"
          onClick={() => void save()}
          disabled={saving}
        >
          <Save className="size-5" aria-hidden />
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>

      {/* Floating preview button */}
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className="fixed bottom-6 right-6 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-black active:scale-[0.98]"
        aria-label="Preview Kartu"
      >
        <Eye className="size-4" aria-hidden /> Preview Kartu
      </button>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92dvh] max-w-3xl overflow-y-auto rounded-2xl p-4">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">Preview Kartu</DialogTitle>
            <DialogDescription>
              Simulasi kartu final dari data draf yang sedang diedit.
            </DialogDescription>
          </DialogHeader>
          <div className="mx-auto w-full max-w-sm overflow-hidden rounded-[2rem] border border-border shadow-card">
            <BusinessCard card={card} mode="live" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setPreviewOpen(false)}
            >
              Tutup Preview
            </Button>
            <Button
              type="button"
              className="h-11"
              disabled={saving}
              onClick={() => {
                setPreviewOpen(false);
                void save();
              }}
            >
              Simpan Perubahan Sekarang
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PhotoCropDialog
        image={cropImage}
        shape="circle"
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
    </section>
  );
}
