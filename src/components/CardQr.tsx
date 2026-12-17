import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { Download } from "lucide-react";

interface Props {
  value: string;
  /** Short line under the title, e.g. where the QR leads. */
  description: string;
  compact?: boolean;
  /** Public card profile page: slimmer padding and a 124px code. */
  publicView?: boolean;
  /** Preview cards show the download button but it does nothing. */
  interactive?: boolean;
  fileName?: string;
  /** Colours the template gives the QR block; white with a dark button when absent. */
  panel?: {
    bg: string;
    text: string;
    buttonBg: string;
    buttonText: string;
    border?: string;
    shadow?: string;
  };
  /** "row": code beside the text. "stack": code above the text, all centred. */
  layout?: "row" | "stack";
  /** Title above the description; "Scan QR Saya" when absent. */
  title?: string;
}

function buildMatrix(value: string, level: "M" | "Q" = "M") {
  const qr = qrcode(0, level);
  qr.addData(value);
  qr.make();
  return { count: qr.getModuleCount(), isDark: (r: number, c: number) => qr.isDark(r, c) };
}

/**
 * Quiet zone in modules. The QR standard (ISO/IEC 18004) asks for 4 light modules on every
 * side so phone cameras, Google Camera and print scanners can find the code.
 */
const QUIET = 4;

/**
 * Saves a clean black-on-white QR as PNG. The image is always square and a little larger than
 * `px`; each module gets a whole number of pixels so the edges stay sharp when printed.
 * Downloads use error correction level Q (about 25% damage tolerance) for print safety.
 */
export function downloadQrPng(value: string, fileName: string, px = 1024) {
  const { count, isDark } = buildMatrix(value, "Q");
  const scale = Math.max(2, Math.ceil(px / (count + QUIET * 2)));
  const size = (count + QUIET * 2) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++)
      if (isDark(r, c)) ctx.fillRect((c + QUIET) * scale, (r + QUIET) * scale, scale, scale);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Small horizontal QR block: code on the left, title, text and download on the right. */
export function CardQr({
  value,
  description,
  compact = false,
  publicView = false,
  interactive = true,
  fileName = "qr-kartubisnisku.png",
  panel,
  layout = "row",
  title = "Scan QR Saya",
}: Props) {
  const { path, box } = useMemo(() => {
    const { count, isDark } = buildMatrix(value);
    let d = "";
    for (let r = 0; r < count; r++)
      for (let c = 0; c < count; c++) if (isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { path: d, box: `${-QUIET} ${-QUIET} ${count + QUIET * 2} ${count + QUIET * 2}` };
  }, [value]);

  // The 4-module quiet zone shrinks the drawn modules, so the on-screen SVG grows a little.
  const px = publicView ? 124 : compact ? 96 : 136;
  const btn =
    "inline-flex items-center gap-1.5 rounded-full font-semibold " +
    (publicView
      ? "mt-1.5 min-h-8 px-3 text-[11px]"
      : compact
        ? "mt-2 min-h-7 px-3 text-[11px]"
        : "mt-2 min-h-10 px-4 text-sm");
  const btnStyle = {
    background: panel?.buttonBg ?? "#171717",
    color: panel?.buttonText ?? "#FFFFFF",
  };

  const stacked = layout === "stack";

  return (
    <div
      className={
        stacked
          ? publicView
            ? "flex w-full flex-col items-center gap-1.5 rounded-xl p-3 text-center shadow-md"
            : "flex w-full flex-col items-center gap-2 rounded-2xl p-4 text-center shadow-md"
          : publicView
            ? "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-xl p-2.5 text-left shadow-md"
            : "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 text-left shadow-md"
      }
      style={{
        background: panel?.bg ?? "#FFFFFF",
        color: panel?.text ?? "#1A1A1A",
        border: panel?.border ? `3px solid ${panel.border}` : undefined,
        boxShadow: panel?.shadow,
        fontFamily: '"Poppins", system-ui, sans-serif',
      }}
    >
      <svg
        role="img"
        aria-label="QR Code kartu"
        viewBox={box}
        width={px}
        height={px}
        shapeRendering="crispEdges"
        className="shrink-0"
        style={{
          width: px,
          height: px,
          // A QR must sit on white: some template panels are dark.
          background: "#FFFFFF",
          padding: 6,
          borderRadius: 8,
          boxSizing: "content-box",
        }}
      >
        <path d={path} fill="#000000" />
      </svg>
      <div className="min-w-0">
        <p
          className={
            publicView
              ? "text-sm font-bold leading-tight"
              : compact
                ? "text-sm font-bold leading-tight"
                : "text-base font-bold leading-tight"
          }
        >
          {title}
        </p>
        <p
          className={
            publicView || compact ? "mt-0.5 text-[11px] opacity-80" : "mt-0.5 text-xs opacity-80"
          }
        >
          {description}
        </p>
        {interactive ? (
          <button
            type="button"
            onClick={() => downloadQrPng(value, fileName)}
            className={`${btn} cursor-pointer`}
            style={btnStyle}
          >
            <Download className="size-3.5 shrink-0" aria-hidden />
            Download
          </button>
        ) : (
          <span className={btn} style={btnStyle}>
            <Download className="size-3.5 shrink-0" aria-hidden />
            Download
          </span>
        )}
      </div>
    </div>
  );
}
