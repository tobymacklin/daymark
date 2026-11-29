"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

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
  dateLabel?: string | null;
  artworkSrc?: string | null;
  photoSrc?: string | null;
  note?: string | null;
  fileName: string;
};

export function ShareCard({
  kicker,
  title,
  line,
  dateLabel,
  artworkSrc,
  photoSrc,
  note,
  fileName,
}: ShareCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [includePhoto, setIncludePhoto] = useState(false);
  const [includeNote, setIncludeNote] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancel = false;
    setReady(false);
    drawCard(canvas, {
      kicker,
      title,
      line,
      dateLabel,
      artworkSrc,
      photoSrc: includePhoto ? photoSrc : null,
      note: includeNote ? note : null,
      site: siteLabel(),
    })
      .then(() => {
        if (!cancel) {
          setReady(true);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancel) setError("The card could not be prepared.");
      });
    return () => {
      cancel = true;
    };
  }, [artworkSrc, dateLabel, includeNote, includePhoto, kicker, line, note, photoSrc, title]);

  async function onShare() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      setError("The card could not be prepared.");
      return;
    }
    const file = new File([blob], fileName, { type: "image/png" });
    const text = `${title} — Daymark`;
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Daymark", text });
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
  }

  return (
    <section className="space-y-3">
      <h2 className="text-[1.0625rem] font-semibold">Share card</h2>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={1280}
        aria-label={`Share card for ${title}`}
        className="h-auto w-full max-w-[340px] rounded-2xl"
      />
      {photoSrc ? (
        <label className="flex min-h-12 items-center gap-3 text-[1rem]">
          <input
            type="checkbox"
            checked={includePhoto}
            onChange={(event) => setIncludePhoto(event.target.checked)}
            className="h-5 w-5 accent-action-green"
          />
          Include your photo
        </label>
      ) : null}
      {note ? (
        <label className="flex min-h-12 items-center gap-3 text-[1rem]">
          <input
            type="checkbox"
            checked={includeNote}
            onChange={(event) => setIncludeNote(event.target.checked)}
            className="h-5 w-5 accent-action-green"
          />
          Include your note
        </label>
      ) : null}
      {error ? (
        <p className="text-[0.9375rem] text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" onClick={() => void onShare()} disabled={!ready}>
        Share
      </Button>
    </section>
  );
}

type CardDraw = {
  kicker: string;
  title: string;
  line: string;
  dateLabel?: string | null;
  artworkSrc?: string | null;
  photoSrc?: string | null;
  note?: string | null;
  site: string;
};

async function drawCard(canvas: HTMLCanvasElement, card: CardDraw) {
  const display = fontFamily("font-display");
  const body = fontFamily("font-sans");
  await document.fonts.load(`700 48px ${display}`);
  await document.fonts.load(`600 72px ${display}`);
  await document.fonts.load(`500 36px ${body}`);
  await document.fonts.ready;

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("No canvas.");
  measure.font = `600 72px ${display}`;
  const titleLines = wrap(measure, card.title.replace(/\.$/, ""), WIDTH - 160).slice(0, 4);
  measure.font = `500 36px ${body}`;
  const metaLines = wrap(measure, card.line, WIDTH - 160).slice(0, 2);
  const noteText = card.note?.replace(/\s+/g, " ").trim() ?? "";
  measure.font = `500 36px ${body}`;
  const noteLines = noteText ? wrap(measure, noteText, WIDTH - 160).slice(0, 4) : [];
  measure.font = `600 36px ${display}`;
  const taglines = wrap(measure, TAGLINE, WIDTH - 160);

  const [mark, art, photo] = await Promise.all([
    loadOptional("/brand/mark.png"),
    card.artworkSrc ? loadOptional(card.artworkSrc) : Promise.resolve(null),
    card.photoSrc ? loadOptional(card.photoSrc) : Promise.resolve(null),
  ]);

  let height = 220;
  if (art) height += 420;
  height += titleLines.length * 88 + 24;
  height += metaLines.length * 52;
  if (card.dateLabel) height += 56;
  if (photo) height += 500;
  if (noteLines.length > 0) height += 28 + noteLines.length * 52;
  height += 72 + taglines.length * 48 + 88;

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
  ctx.fillText("daymark.", mark ? 212 : 80, 96);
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
  for (const meta of metaLines) {
    ctx.fillText(meta, 80, y);
    y += 52;
  }
  if (card.dateLabel) {
    ctx.fillText(card.dateLabel, 80, y);
    y += 56;
  }

  if (photo) {
    y += 20;
    cover(ctx, photo, 80, y, WIDTH - 160, 440, 32);
    y += 460;
  }

  if (noteLines.length > 0) {
    y += 28;
    ctx.fillStyle = INK;
    ctx.font = `500 36px ${body}`;
    for (const noteLine of noteLines) {
      ctx.fillText(noteLine, 80, y);
      y += 52;
    }
  }

  y = Math.max(y + 48, height - (64 + taglines.length * 48 + 56));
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
  ctx.fillStyle = SOFT;
  ctx.font = `500 30px ${body}`;
  ctx.fillText(card.site, 80, y + 8);
}

function fontFamily(className: string): string {
  const probe = document.createElement("span");
  probe.className = className;
  probe.textContent = "daymark";
  document.body.appendChild(probe);
  const family = getComputedStyle(probe).fontFamily || "sans-serif";
  probe.remove();
  return family;
}

function siteLabel(): string {
  const host = window.location.host;
  if (host.startsWith("localhost") || host.startsWith("127.")) return "daymark";
  return host;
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

function cover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale;
  const sh = height / scale;
  ctx.save();
  roundPath(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
  ctx.restore();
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
