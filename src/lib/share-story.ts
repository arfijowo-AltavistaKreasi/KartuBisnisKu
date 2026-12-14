import qrcode from "qrcode-generator";
import { cardActions, type CardData } from "./cards";
import { cardUrl } from "./brand";
import {
  CUSTOM_AI_TEMPLATE_ID,
  getTemplate,
  templateFromTheme,
  type CardTemplate,
} from "./templates";

/** Story size for WhatsApp status and Instagram story. */
const WIDTH = 1080;
const HEIGHT = 1920;
const PAD = 72;
const HEX = /#[0-9a-fA-F]{3,6}/g;

/** The template a card renders with, including its SUPER PRO AI theme. */
function templateOf(card: CardData): CardTemplate {
  return card.templateId === CUSTOM_AI_TEMPLATE_ID
    ? templateFromTheme(card.customTheme)
    : getTemplate(card.templateId);
}

function firstHex(value: string, fallback: string): string {
  return value.match(HEX)?.[0] ?? fallback;
}

/** Draws the template background: a diagonal gradient from its own colours, or one colour. */
function paintBackground(ctx: CanvasRenderingContext2D, template: CardTemplate): void {
  const colours = template.background.match(HEX) ?? [];
  if (colours.length >= 2) {
    const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, colours[0]!);
    gradient.addColorStop(1, colours[colours.length - 1]!);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = colours[0] ?? "#F7EFE4";
  }
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Cuts text into lines that fit `maxWidth`; the last line gets an ellipsis. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1] ?? "";
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, height / 2, width / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawQr(ctx: CanvasRenderingContext2D, value: string, size: number): void {
  const qr = qrcode(0, "Q");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 4;
  const scale = Math.max(2, Math.floor(size / (count + quiet * 2)));
  const drawn = (count + quiet * 2) * scale;
  const offset = Math.round((size - drawn) / 2);
  ctx.save();
  ctx.translate(offset, offset);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++)
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
  ctx.restore();
}

/**
 * Draws the card as a 1080 × 1920 PNG for WhatsApp status or an Instagram story: colours,
 * name, business, buttons and a QR that opens the card. No photo, so the result is small
 * and never blocked by a missing image.
 */
export function buildStoryCanvas(card: CardData): HTMLCanvasElement {
  const template = templateOf(card);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");

  paintBackground(ctx, template);
  ctx.textBaseline = "alphabetic";

  // Brand line.
  ctx.fillStyle = template.muted;
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillText("KartuBisnisKu", PAD, PAD + 30);

  // Initial circle.
  const initial = (card.businessName || card.fullName || "K").trim().charAt(0).toUpperCase();
  const circle = 190;
  ctx.fillStyle = firstHex(template.primaryBg, template.ring);
  ctx.beginPath();
  ctx.arc(PAD + circle / 2, PAD + 110 + circle / 2, circle / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = template.primaryText;
  ctx.font = "700 86px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(initial, PAD + circle / 2, PAD + 110 + circle / 2 + 30);
  ctx.textAlign = "left";

  let y = PAD + 110 + circle + 90;

  // Business name, then the person.
  ctx.fillStyle = template.text;
  ctx.font = "800 74px system-ui, sans-serif";
  for (const line of wrapText(
    ctx,
    card.businessName || card.fullName || "Kartu Saya",
    WIDTH - PAD * 2,
    2,
  )) {
    ctx.fillText(line, PAD, y);
    y += 84;
  }
  ctx.fillStyle = template.muted;
  ctx.font = "500 42px system-ui, sans-serif";
  const person = [card.fullName, card.role].filter(Boolean).join(" · ");
  if (person && person !== card.businessName) {
    for (const line of wrapText(ctx, person, WIDTH - PAD * 2, 2)) {
      ctx.fillText(line, PAD, y);
      y += 52;
    }
  }

  y += 20;
  if (card.description) {
    ctx.font = "400 34px system-ui, sans-serif";
    for (const line of wrapText(ctx, card.description, WIDTH - PAD * 2, 4)) {
      ctx.fillText(line, PAD, y);
      y += 48;
    }
  }

  // Buttons: only the ones that fit above the QR panel.
  const qrPanel = 470;
  const qrTop = HEIGHT - PAD - qrPanel;
  const buttons = cardActions(card).filter((action) => action.href);
  y += 24;
  const buttonHeight = 96;
  const maxButtons = Math.max(0, Math.floor((qrTop - 40 - y) / (buttonHeight + 24)));
  for (const action of buttons.slice(0, Math.min(5, maxButtons))) {
    ctx.fillStyle = template.buttonBg;
    roundedRect(ctx, PAD, y, WIDTH - PAD * 2, buttonHeight, 48);
    ctx.fill();
    ctx.strokeStyle = template.buttonBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = template.buttonText;
    ctx.font = "600 38px system-ui, sans-serif";
    const label = wrapText(ctx, action.label, WIDTH - PAD * 2 - 80, 1)[0] ?? action.label;
    ctx.fillText(label, PAD + 40, y + buttonHeight / 2 + 14);
    y += buttonHeight + 24;
  }

  // QR panel: play it safe with a white card so every camera can read it.
  ctx.fillStyle = "#FFFFFF";
  roundedRect(ctx, PAD, qrTop, WIDTH - PAD * 2, qrPanel, 48);
  ctx.fill();
  const qrSize = 340;
  // Put the QR inside the white panel, on the left, so it never covers the text above.
  const qrX = PAD + 32;
  const qrY = qrTop + Math.round((qrPanel - qrSize) / 2);
  ctx.save();
  ctx.translate(qrX, qrY);
  drawQr(ctx, `${cardUrl(card.slug)}?src=qr`, qrSize);
  ctx.restore();
  ctx.fillStyle = "#111111";
  ctx.font = "700 38px system-ui, sans-serif";
  ctx.fillText("Scan untuk buka kartu", PAD + qrSize + 56, qrTop + 170);
  ctx.fillStyle = "#555555";
  ctx.font = "400 30px system-ui, sans-serif";
  const url = cardUrl(card.slug).replace(/^https?:\/\//, "");
  for (const [index, line] of wrapText(ctx, url, WIDTH - PAD * 2 - qrSize - 80, 3).entries()) {
    ctx.fillText(line, PAD + qrSize + 56, qrTop + 220 + index * 40);
  }

  return canvas;
}

/** Saves the story image as PNG; named after the card so the owner can find it. */
export async function downloadStoryImage(card: CardData): Promise<void> {
  const canvas = buildStoryCanvas(card);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gambar story belum bisa dibuat. Coba sekali lagi.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `story-${card.slug || "kartu"}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
