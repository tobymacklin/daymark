"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { parseMemoryNote } from "@/features/daily/memory-prompts";

const WIDTH = 1080;
const INK = "#202b25";
const SOFT = "#3e4c44";
const PAPER = "#f7f5ef";
const GREEN = "#294f40";
const SAGE = "#dde9df";
const TAGLINE = "Make today different enough to remember.";

export type ShareCardProps = {
  kicker: string;
  title: string;
  line: string;
  /** A short fact under the goal, such as Bronze · 50 XP. */
  meta?: string | null;
  dateLabel?: string | null;
  artworkSrc?: string | null;
  photoSrc?: string | null;
  note?: string | null;
  /** Extra lines worth keeping on the card, such as a finished list. */
  lines?: string[] | null;
  variant?: "button" | "link";
  label?: string;
  fileName: string;
};

export function ShareCard({
  kicker,
  title,
  line,
  meta,
  dateLabel,
  artworkSrc,
  photoSrc,
  note,
  lines,
  variant = "button",
  label = "Share",
  fileName,
}: ShareCardProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onShare() {
    setPending(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      await drawCard(canvas, { kicker, title, line, meta, dateLabel, artworkSrc, photoSrc, note, lines });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) {
        setError("The card could not be prepared.");
        return;
      }
      const file = new File([blob], fileName, { type: "image/png" });
      const text = `${title} — Daywyn`;
      try {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Daywyn", text });
          return;
        }
      } catch (shareError) {
        if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("The card could not be prepared.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      {error ? (
        <p className="text-[0.9375rem] text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {variant === "link" ? (
        <button
          type="button"
          onClick={() => void onShare()}
          disabled={pending}
          className="inline-flex min-h-12 items-center text-[1rem] font-semibold text-action-green underline-offset-4 hover:underline disabled:opacity-50"
        >
          {pending ? "Preparing…" : label}
        </button>
      ) : (
        <Button type="button" onClick={() => void onShare()} disabled={pending}>
          {pending ? "Preparing…" : label}
        </Button>
      )}
    </div>
  );
}

type CardDraw = {
  kicker: string;
  title: string;
  line: string;
  meta?: string | null;
  dateLabel?: string | null;
  artworkSrc?: string | null;
  photoSrc?: string | null;
  note?: string | null;
  lines?: string[] | null;
};

async function drawCard(canvas: HTMLCanvasElement, card: CardDraw) {
  const display = fontFamily("font-display");
  const body = fontFamily("font-sans");
  await document.fonts.load(`700 48px ${display}`);
  await document.fonts.load(`600 72px ${display}`);
  await document.fonts.load(`500 36px ${body}`);
  await document.fonts.load(`600 36px ${body}`);
  await document.fonts.load(`600 28px ${body}`);
  await document.fonts.load(`500 40px ${body}`);
  await document.fonts.ready;

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("No canvas.");
  const textWidth = WIDTH - 160;
  measure.font = `600 72px ${display}`;
  const titleLines = wrap(measure, card.title.replace(/\.$/, ""), textWidth).slice(0, 4);
  measure.font = `500 36px ${body}`;
  const metaLines = wrap(measure, card.line, textWidth).slice(0, 3);
  const badge = card.meta?.trim() ? wrap(measure, card.meta.trim(), textWidth).slice(0, 1) : [];
  measure.font = `500 40px ${body}`;
  const details = detailRows(measure, card.note, textWidth);
  const prose = details ? [] : proseLines(measure, card.note, textWidth);
  measure.font = `500 36px ${body}`;
  const kept = keptLines(measure, card.lines, textWidth);
  measure.font = `600 36px ${display}`;
  const taglines = wrap(measure, TAGLINE, textWidth);

  const [mark, art, photo] = await Promise.all([
    loadOptional("/brand/mark.png"),
    card.artworkSrc ? loadOptional(card.artworkSrc) : Promise.resolve(null),
    card.photoSrc ? loadOptional(card.photoSrc) : Promise.resolve(null),
  ]);
  const photoBox = photo ? fittedPhoto(photo, textWidth, 780) : null;

  let height = 220;
  if (art) height += 420;
  height += titleLines.length * 88 + 24;
  height += metaLines.length * 52;
  height += badge.length * 52;
  if (card.dateLabel) height += 56;
  height += detailsHeight(details) + proseHeight(prose) + keptHeight(kept);
  if (photoBox) height += 36 + photoBox.height;
  height += 72 + taglines.length * 48 + 56;

  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas.");
  ctx.textBaseline = "top";

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = SAGE;
  ctx.beginPath();
  ctx.arc(140, 20, 220, 0, Math.PI * 2);
  ctx.fill();

  if (mark) roundImage(ctx, mark, 80, 72, 108, 108, 24);
  ctx.fillStyle = GREEN;
  ctx.font = `700 52px ${display}`;
  ctx.fillText("daywyn.", mark ? 212 : 80, 96);
  ctx.fillStyle = SOFT;
  ctx.font = `600 36px ${display}`;
  ctx.textAlign = "right";
  ctx.fillText(card.kicker, WIDTH - 80, 108);
  ctx.textAlign = "left";

  let y = 230;
  if (art) {
    const size = 380;
    ctx.drawImage(art, (WIDTH - size) / 2, y, size, size);
    y += 420;
  }

  ctx.fillStyle = INK;
  ctx.font = `600 72px ${display}`;
  for (const titleLine of titleLines) {
    ctx.fillText(titleLine, 80, y);
    y += 88;
  }
  y += 12;

  ctx.fillStyle = SOFT;
  ctx.font = `500 36px ${body}`;
  for (const metaLine of metaLines) {
    ctx.fillText(metaLine, 80, y);
    y += 52;
  }
  if (badge.length > 0) {
    ctx.fillStyle = INK;
    ctx.font = `600 36px ${body}`;
    ctx.fillText(badge[0], 80, y);
    y += 52;
    ctx.fillStyle = SOFT;
    ctx.font = `500 36px ${body}`;
  }
  if (card.dateLabel) {
    ctx.fillText(card.dateLabel, 80, y);
    y += 56;
  }

  if (details) {
    y += 12;
    for (const detail of details) {
      ctx.fillStyle = SOFT;
      ctx.font = `600 28px ${body}`;
      ctx.fillText(detail.label, 80, y);
      y += 40;
      ctx.fillStyle = INK;
      ctx.font = `500 40px ${body}`;
      for (const valueLine of detail.lines) {
        ctx.fillText(valueLine, 80, y);
        y += 52;
      }
      y += 16;
    }
  } else if (prose.length > 0) {
    y += 20;
    ctx.fillStyle = INK;
    ctx.font = `500 40px ${body}`;
    for (const proseLine of prose) {
      ctx.fillText(proseLine, 80, y);
      y += 52;
    }
  }

  if (kept.length > 0) {
    y += 16;
    ctx.fillStyle = INK;
    ctx.font = `500 36px ${body}`;
    for (const keptLine of kept) {
      ctx.fillText(keptLine, 80, y);
      y += 48;
    }
  }

  if (photo && photoBox) {
    y += 24;
    const x = 80 + (textWidth - photoBox.width) / 2;
    roundImage(ctx, photo, x, y, photoBox.width, photoBox.height, 32);
    y += photoBox.height;
  }

  y = Math.max(y + 48, height - (36 + taglines.length * 48 + 48));
  ctx.strokeStyle = "rgba(32, 43, 37, 0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(WIDTH - 80, y);
  ctx.stroke();
  y += 28;

  ctx.fillStyle = INK;
  ctx.font = `600 36px ${display}`;
  for (const tag of taglines) {
    ctx.fillText(tag, 80, y);
    y += 48;
  }
}

function fontFamily(className: string): string {
  const probe = document.createElement("span");
  probe.className = className;
  probe.textContent = "daywyn";
  document.body.appendChild(probe);
  const family = getComputedStyle(probe).fontFamily || "sans-serif";
  probe.remove();
  return family;
}

function loadOptional(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

type DetailRow = { label: string; lines: string[] };

function detailRows(ctx: CanvasRenderingContext2D, note: string | null | undefined, maxWidth: number): DetailRow[] | null {
  const parsed = parseMemoryNote(note ?? null);
  if (!parsed) return null;
  return parsed.slice(0, 8).map((detail) => ({
    label: detail.label,
    lines: wrap(ctx, detail.value, maxWidth).slice(0, 3),
  }));
}

function proseLines(ctx: CanvasRenderingContext2D, note: string | null | undefined, maxWidth: number): string[] {
  const text = note?.replace(/\s+/g, " ").trim() ?? "";
  return text ? wrap(ctx, text, maxWidth).slice(0, 4) : [];
}

function detailsHeight(details: DetailRow[] | null): number {
  if (!details || details.length === 0) return 0;
  return 12 + details.reduce((sum, detail) => sum + 40 + detail.lines.length * 52 + 16, 0);
}

function proseHeight(lines: string[]): number {
  return lines.length > 0 ? 20 + lines.length * 52 : 0;
}

function keptLines(ctx: CanvasRenderingContext2D, lines: string[] | null | undefined, maxWidth: number): string[] {
  const source = (lines ?? []).map((line) => line.trim()).filter(Boolean);
  const shown = source.slice(0, 12);
  const wrapped = shown.flatMap((line) => wrap(ctx, line, maxWidth).slice(0, 2));
  if (source.length > shown.length) wrapped.push(`And ${source.length - shown.length} more`);
  return wrapped;
}

function keptHeight(lines: string[]): number {
  return lines.length > 0 ? 16 + lines.length * 48 : 0;
}

function fittedPhoto(image: HTMLImageElement, maxWidth: number, maxHeight: number): { width: number; height: number } {
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}

function roundImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.save();
  roundPath(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, x, y, width, height);
  ctx.restore();
}

function roundPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
