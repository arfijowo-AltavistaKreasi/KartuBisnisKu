import { useEffect, useState } from "react";
import { Camera, Crop, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AiCopyBlock } from "@/components/AiCopyBlock";
import { PhotoCropDialog } from "@/components/PhotoCropDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/api";
import {
  applyTierRules,
  DESCRIPTION_MAX,
  LINK_TYPE_ORDER,
  LINK_TYPES,
  type CardData,
  type LinkType,
} from "@/lib/cards";
import { TIER_RULES, type Tier } from "@/lib/templates";

const SELECT =
  "h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

interface Props {
  card: CardData;
  tier: Tier;
  onSaved: (card: CardData) => void;
}

/** Edit form of a paid card: data, photo crop and buttons (including custom ones). */
export function CardEditor({ card: initial, tier, onSaved }: Props) {
  const [card, setCard] = useState<CardData>(initial);
  const [cropImage, setCropImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => setCard(initial), [initial]);

  const rules = TIER_RULES[tier];
  const update = (patch: Partial<CardData>) =>
    setCard((current) => applyTierRules({ ...current, ...patch, tier }));

  const usedTypes = card.links.map((link) => link.type);
  const customCount = card.links.filter((link) => link.type === "custom").length;
  const freeTypes = LINK_TYPE_ORDER.filter(
    (type) => type !== "custom" && !usedTypes.includes(type),
  );
  const canAddLink = card.links.length < rules.maxLinks && freeTypes.length > 0;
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

  const onPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImage(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => toast.error("Foto tidak bisa dibaca. Coba foto lain.");
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!card.fullName.trim()) {
      toast.error("Isi Nama Profil dulu ya.");
      return;
    }
    setSaving(true);
    try {
      const payload = applyTierRules({ ...card, tier });
      await postJson("/api/user/card", { card: payload });
      onSaved(payload);
      toast.success("Perubahan kartu tersimpan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kartu gagal disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Edit Kartu</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Perubahan langsung berlaku di link kartumu setelah disimpan.
        </p>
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

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="edit-name" className="text-sm font-medium">
            Nama Profil
          </Label>
          <Input
            id="edit-name"
            value={card.fullName}
            onChange={(event) => update({ fullName: event.target.value })}
            maxLength={80}
            className="h-12 text-base"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="edit-business" className="text-sm font-medium">
            Nama Bisnis
          </Label>
          <Input
            id="edit-business"
            value={card.businessName}
            onChange={(event) => update({ businessName: event.target.value })}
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
          businessName={card.businessName || card.fullName}
          bidangUsaha={card.role}
          onApply={(copy) =>
            update({
              description: copy.bio.slice(0, DESCRIPTION_MAX),
              ...(tier === "superpro" && copy.promo ? { promo: copy.promo.slice(0, 60) } : {}),
            })
          }
        />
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
                      Pelanggan bisa menyimpan kontakmu ke HP.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeLink(index)}
                  aria-label={`Hapus tombol ${info.label}`}
                  className="flex size-12 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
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

      <PhotoCropDialog
        image={cropImage}
        onClose={() => setCropImage(null)}
        onSave={(photo) => {
          update({ photo });
          setCropImage(null);
        }}
      />
    </section>
  );
}
