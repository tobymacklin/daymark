"use client";

import { useRef, useState } from "react";

const KEEP = new Set(["image/jpeg", "image/png", "image/webp"]);
const COMPRESS_OVER = 1_500_000;

/**
 * One button opens the phone's own sheet, which offers the camera and the library.
 * The accept value keeps that sheet from being the photo-only picker that hides the camera.
 */
export function PhotoField({
  name = "photo",
  required = false,
  onChosen,
}: {
  name?: string;
  required?: boolean;
  onChosen?: (chosen: boolean) => void;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const chosenRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("No photo chosen");

  function store(file: File) {
    const chosen = chosenRef.current;
    if (!chosen) return;
    const data = new DataTransfer();
    data.items.add(file);
    chosen.files = data.files;
    setCaption("Photo ready");
    onChosen?.(true);
  }

  async function useFile(file: File | undefined) {
    if (!file) return;
    store(file);
    const ready = await asJpeg(file);
    if (ready !== file) store(ready);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-[0.9375rem] font-medium">
        Photo{required ? null : <span className="font-normal text-ink-soft"> optional</span>}
      </span>
      <button type="button" className={control} onClick={() => pickerRef.current?.click()}>
        Add a photo
      </button>
      <p className="text-[0.9375rem] text-ink-soft">{caption}</p>
      <input
        ref={pickerRef}
        type="file"
        accept="image/*,android/allow-camera"
        className={picker}
        tabIndex={-1}
        aria-label="Add a photo"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void useFile(file);
        }}
      />
      <input ref={chosenRef} name={name} type="file" className={picker} tabIndex={-1} aria-hidden />
    </div>
  );
}

const control =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-sage px-4 text-[0.9375rem] font-semibold text-action-green";

const picker = "fixed top-0 left-0 h-px w-px opacity-[0.01]";

async function asJpeg(file: File): Promise<File> {
  if (KEEP.has(file.type) && file.size <= COMPRESS_OVER) return file;
  try {
    const image = await loadImage(file);
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    image.src = url;
  });
}
