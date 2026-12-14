import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { CardData } from "@/lib/cards";
import { downloadStoryImage } from "@/lib/share-story";

interface Props {
  card: CardData;
  className?: string;
}

/** Saves the card as a 1080 × 1920 PNG for WhatsApp status or an Instagram story. */
export function ShareStoryButton({ card, className }: Props) {
  const [busy, setBusy] = useState(false);

  const onClick = () => {
    setBusy(true);
    void downloadStoryImage(card)
      .then(() => toast.success("Gambar story tersimpan. Unggah ke status WA atau Instagram."))
      .catch((error: unknown) =>
        toast.error(
          error instanceof Error ? error.message : "Gambar story belum bisa dibuat. Coba lagi.",
        ),
      )
      .finally(() => setBusy(false));
  };

  return (
    <Button type="button" className={className} onClick={onClick} disabled={busy}>
      <Share2 className="size-4" aria-hidden />
      {busy ? "Menyiapkan gambar..." : "Bagikan ke Story"}
    </Button>
  );
}
