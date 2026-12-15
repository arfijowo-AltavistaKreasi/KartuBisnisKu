import { useState } from "react";
import { Sparkles } from "lucide-react";
import { postJson } from "@/lib/api";
import { useAiEnabled } from "@/lib/membership";
import type { Tier } from "@/lib/templates";
import { cn } from "@/lib/utils";

const TONES = ["Ramah/Santai", "Resmi/Profesional", "Promosi"] as const;
type Tone = (typeof TONES)[number];

const TONE_TO_API: Record<Tone, "Santai" | "Profesional" | "Persuasif"> = {
  "Ramah/Santai": "Santai",
  "Resmi/Profesional": "Profesional",
  Promosi: "Persuasif",
};

export interface AiCopy {
  bio: string;
  promo: string;
}

interface Props {
  businessName: string;
  /** Short hint of what the business does, e.g. the role or category. */
  bidangUsaha: string;
  tier: Tier;
  onApply: (copy: AiCopy) => void;
  className?: string;
}

const LIMIT_NOTE: Record<Tier, string> = {
  free: "Paket FREE: 2 kali racik per hari.",
  pro: "Paket PRO: akses penuh, maksimal 10 kali per hari.",
  superpro: "Paket SUPER PRO: akses penuh, maksimal 30 kali per hari.",
};

/** "Racik Bio & Promo AI": writes a bio and promo with Gemini on the server. */
export function AiCopyBlock({ businessName, bidangUsaha, tier, onApply, className }: Props) {
  const [tone, setTone] = useState<Tone>("Ramah/Santai");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const aiEnabled = useAiEnabled();
  const aiOff = aiEnabled === false;

  const generate = async () => {
    if (!businessName.trim()) {
      setMessage("Isi Nama Bisnis dulu supaya AI bisa meracik.");
      return;
    }
    const words = `${businessName} ${bidangUsaha}`.trim().split(/\s+/).filter(Boolean);
    if (words.length < 2) {
      setMessage(
        "Tulis minimal 2–3 kata tentang usahamu (contoh: jual soto ayam kampung) agar AI bisa meraciknya.",
      );
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const copy = await postJson<AiCopy>("/api/ai/copywrite", {
        namaBisnis: businessName.trim(),
        bidangUsaha: bidangUsaha.trim(),
        tone: TONE_TO_API[tone],
      });
      onApply({ bio: copy.bio, promo: copy.promo });
      setMessage("Teks AI sudah diisi. Kamu masih bisa mengeditnya.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Fitur AI belum bisa dipakai sekarang. Coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-3 sm:p-4",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Sparkles className="size-4 shrink-0 text-primary" aria-hidden />✨ Buatkan Deskripsi
        Otomatis dengan AI
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Pilih gaya bahasa, lalu biarkan AI mengisi deskripsi. {LIMIT_NOTE[tier]}
      </p>

      <div role="radiogroup" aria-label="Gaya bahasa" className="mt-3 grid grid-cols-3 gap-1.5">
        {TONES.map((item) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={tone === item}
            onClick={() => setTone(item)}
            className={cn(
              "h-10 rounded-lg border text-xs font-semibold transition-colors sm:text-sm",
              tone === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary/50",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {aiOff && (
        <p className="mt-2 rounded-lg bg-muted p-2 text-xs text-muted-foreground">
          Fitur AI belum aktif di server. Isi deskripsi secara manual, atau minta admin menambah
          secret GEMINI_API_KEY.
        </p>
      )}

      <button
        type="button"
        onClick={() => void generate()}
        disabled={loading || aiOff}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        <Sparkles className={cn("size-4", loading && "animate-pulse")} aria-hidden />
        {loading ? "Meracik teks..." : "✨ Buatkan Deskripsi Otomatis dengan AI"}
      </button>

      {message && (
        <p role="status" className="mt-2 text-xs font-medium text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}
