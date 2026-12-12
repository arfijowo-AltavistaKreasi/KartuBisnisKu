import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Check, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Exported photos must stay below this, under the 350 kB limit of the server. */
const TARGET_BYTES = 330 * 1024;
const OUT_SIZE = 480;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function dataUrlBytes(url: string): number {
  const comma = url.indexOf(",");
  if (comma < 0) return 0;
  const base64 = url.slice(comma + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface Props {
  /** Image to crop: a data URL or an object URL. */
  image: string | null;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

/** Canvas crop with drag and zoom, exported as a small square JPEG. */
export function PhotoCropDialog({ image, onSave, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Load the picture again whenever a new one arrives.
  useEffect(() => {
    setReady(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    if (!image) {
      imgRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setReady(true);
    };
    img.src = image;
  }, [image]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !ready) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const side = Math.min(img.naturalWidth, img.naturalHeight) / zoom;
    const maxX = (img.naturalWidth - side) / 2;
    const maxY = (img.naturalHeight - side) / 2;
    const x = clamp(offset.x, -maxX, maxX);
    const y = clamp(offset.y, -maxY, maxY);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, OUT_SIZE, OUT_SIZE);
    ctx.drawImage(
      img,
      img.naturalWidth / 2 + x - side / 2,
      img.naturalHeight / 2 + y - side / 2,
      side,
      side,
      0,
      0,
      OUT_SIZE,
      OUT_SIZE,
    );
  }, [offset, zoom, ready]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!imgRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!drag || !img || !canvas) return;
    const shown = canvas.getBoundingClientRect().width || OUT_SIZE;
    const ratio = Math.min(img.naturalWidth, img.naturalHeight) / zoom / shown;
    setOffset({
      x: drag.offsetX - (event.clientX - drag.x) * ratio,
      y: drag.offsetY - (event.clientY - drag.y) * ratio,
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const save = () => {
    draw();
    const canvas = canvasRef.current;
    if (!canvas) return;
    let quality = 0.85;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrlBytes(dataUrl) > TARGET_BYTES && quality > 0.45) {
      quality = Math.round((quality - 0.1) * 100) / 100;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    if (dataUrlBytes(dataUrl) > TARGET_BYTES) {
      const small = document.createElement("canvas");
      small.width = 320;
      small.height = 320;
      const ctx = small.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 320, 320);
        ctx.drawImage(canvas, 0, 0, 320, 320);
        dataUrl = small.toDataURL("image/jpeg", 0.65);
      }
    }
    onSave(dataUrl);
  };

  return (
    <Dialog open={image !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-md overflow-y-auto rounded-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl">Atur Foto</DialogTitle>
          <DialogDescription>
            Geser foto dengan jari atau mouse, lalu atur zoom. Simpan untuk memakai hasilnya.
          </DialogDescription>
        </DialogHeader>

        <canvas
          ref={canvasRef}
          width={OUT_SIZE}
          height={OUT_SIZE}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="mx-auto block w-full max-w-72 cursor-grab touch-none rounded-full border-4 border-border bg-muted active:cursor-grabbing"
          style={{ aspectRatio: "1 / 1" }}
          role="img"
          aria-label="Pratinjau foto yang diatur"
        />

        <label className="grid gap-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <ZoomIn className="size-4" aria-hidden />
            Zoom
          </span>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-11 w-full accent-primary"
            aria-label="Zoom foto"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="ghost"
            size="lg"
            className="h-12 text-base"
            onClick={onClose}
            type="button"
          >
            Batal
          </Button>
          <Button size="lg" className="h-12 text-base" onClick={save} type="button">
            <Check className="size-5" aria-hidden />
            Pakai Foto
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
