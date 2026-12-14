import { useState } from "react";
import { Lock, Sparkles } from "lucide-react";
import { postJson } from "@/lib/api";
import { useAiEnabled } from "@/lib/membership";
import { BUTTON_RADII, type CustomTheme, type Tier } from "@/lib/templates";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS: { label: string; prompt: string }[] = [
  {
    label: "Kafe Hangat",
    prompt:
      "Kafe hangat dengan warna krem, cokelat susu, dan aksen emas lembut. Tombol membulat penuh, nuansa tenang dan ramah.",
  },
  {
    label: "Klinik Bersih",
    prompt:
      "Klinik yang bersih dan terpercaya: putih, biru muda, dan aksen teal. Sudut tombol lembut, teks gelap yang mudah dibaca.",
  },
  {
    label: "Tech Modern",
    prompt:
      "Teknologi modern dengan latar gelap, gradien neon biru ke ungu, teks putih, dan tombol tegas membulat sedang.",
  },
];

interface Props {
  /** The user's active plan; only SUPER PRO may generate. */
  tier: Tier;
  businessName: string;
  theme: CustomTheme;
  /** True when the card currently uses the AI theme. */
  selected: boolean;
  onApply: (theme: CustomTheme) => void;
  onUpgrade: () => void;
  className?: string;
}

/** "✨ Buat Template Kreasiku (AI)": one permanent AI theme slot for SUPER PRO cards. */
export function AiThemeBuilder({
  tier,
  businessName,
  theme,
  selected,
  onApply,
  onUpgrade,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const unlocked = tier === "superpro";
  const aiEnabled = useAiEnabled();
  const aiOff = aiEnabled === false;

  const generate = async () => {
    if (aiOff) {
      setMessage("Fitur AI belum aktif di server. Minta admin menambah secret GEMINI_API_KEY.");
      return;
    }
    if (prompt.trim().length < 3) {
      setMessage("Tulis dulu gaya desain yang kamu inginkan.");
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const result = await postJson<{ customTheme: CustomTheme; remaining: number }>(
        "/api/ai/custom-template",
        { promptGaya: prompt.trim(), namaBisnis: businessName.trim() },
      );
      onApply(result.customTheme);
      setMessage(
        `Tema "${result.customTheme.themeName}" terapkan ke kartu. Sisa kuota AI hari ini: ${result.remaining}.`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Fitur AI belum bisa dipakai sekarang. Coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <button
        type="button"
        onClick={() => {
          if (!unlocked) {
            onUpgrade();
            return;
          }
          setOpen((value) => !value);
        }}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left transition-all active:scale-[0.98]",
          selected
            ? "border-zinc-900 ring-2 ring-zinc-900"
            : "border-black/[0.06] hover:border-zinc-300",
        )}
      >
        <span
          aria-hidden
          className="size-14 shrink-0 rounded-xl"
          style={{ background: theme.bannerBg }}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold leading-tight text-zinc-900">
              ✨ Buat Template Kreasiku (AI)
            </span>
            <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              SUPER PRO
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-zinc-500">
            {selected
              ? `Tema aktif: ${theme.themeName}`
              : "1 slot tema AI, bisa dibuat ulang kapan saja."}
          </span>
        </span>
        {unlocked ? (
          <Sparkles className="size-4 shrink-0 text-emerald-700" aria-hidden />
        ) : (
          <Lock className="size-4 shrink-0 text-zinc-400" aria-hidden />
        )}
      </button>

      {!unlocked && (
        <div className="grid gap-2 rounded-2xl bg-zinc-50 p-3">
          <p className="text-xs leading-relaxed text-zinc-600">
            Khusus paket SUPER PRO. AI membuat warna, pita gradien, bentuk tombol, dan font kartu
            dari deskripsimu.
          </p>
          <button
            type="button"
            onClick={onUpgrade}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-zinc-800 active:scale-[0.98]"
          >
            Upgrade ke SUPER PRO
          </button>
        </div>
      )}

      {unlocked && open && (
        <div className="grid gap-2 rounded-2xl border border-black/[0.06] bg-white p-3">
          <label htmlFor="ai-theme-prompt" className="text-sm font-semibold text-zinc-900">
            Gaya desain impianmu
          </label>
          <textarea
            id="ai-theme-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value.slice(0, 400))}
            rows={3}
            placeholder="Contoh: toko roti hangat, warna krem dan cokelat, tombol membulat penuh."
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setPrompt(item.prompt)}
                className="min-h-[32px] rounded-full border border-zinc-200/90 bg-white px-3 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                {item.label}
              </button>
            ))}
          </div>
          {aiOff && (
            <p className="rounded-lg bg-zinc-100 p-2 text-xs text-zinc-600">
              Fitur AI belum aktif di server. Minta admin menambah secret GEMINI_API_KEY di Worker.
            </p>
          )}
          <button
            type="button"
            onClick={() => void generate()}
            disabled={loading || aiOff}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60"
          >
            <Sparkles className={cn("size-4", loading && "animate-pulse")} aria-hidden />
            {loading ? "Merancang desain..." : "Generate Desain"}
          </button>
          <div className="flex flex-wrap items-center gap-1.5" aria-hidden>
            {[theme.buttonBg, theme.textPrimary, theme.textSecondary, theme.cardBg].map(
              (colour, index) => (
                <span
                  key={index}
                  className="size-5 rounded-full border border-black/10"
                  style={{ background: colour }}
                />
              ),
            )}
            <span className="text-[11px] text-zinc-500">
              Bentuk tombol:{" "}
              {BUTTON_RADII.indexOf(theme.buttonRadius) >= 0 ? theme.buttonRadius : "-"}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            Satu slot tema per akun. Generate ulang akan menimpa tema tersimpan. Kuota AI mengikuti
            batas harian paket SUPER PRO (30x/hari, dibagi dengan Racik Bio &amp; Promo AI).
          </p>
          {message && (
            <p role="status" className="text-xs font-medium text-zinc-700">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
