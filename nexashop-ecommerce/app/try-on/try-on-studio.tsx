"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { removeLightBorder } from "../../lib/try-on";
import { buttonClass, fieldClass, secondaryClass } from "../components/form-styles";

const initialPosition = { horizontal: 50, vertical: 42, scale: 58, rotation: 0 };

function loadPhoto(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      if (image.naturalWidth * image.naturalHeight > 25_000_000) reject(new Error("Choose a smaller photo."));
      else resolve(image);
    };
    image.onerror = () => reject(new Error("Choose a readable JPEG, PNG or WebP photo."));
    image.src = src;
  });
}

function garmentLayer(image: HTMLImageElement, removeBackground: boolean) {
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 700 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext("2d", { willReadFrequently: removeBackground });
  if (!context) return canvas;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (removeBackground) {
    const layer = context.getImageData(0, 0, canvas.width, canvas.height);
    removeLightBorder(layer.data, canvas.width, canvas.height);
    context.putImageData(layer, 0, 0);
  }
  return canvas;
}

export function TryOnStudio({ productPhoto }: { productPhoto?: string }) {
  const [person, setPerson] = useState<HTMLImageElement>();
  const [garment, setGarment] = useState<HTMLImageElement>();
  const [removeBackground, setRemoveBackground] = useState(true);
  const [position, setPosition] = useState(initialPosition);
  const [error, setError] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const garmentRequest = useRef(0);
  const personRequest = useRef(0);
  const layer = useMemo(() => garment ? garmentLayer(garment, removeBackground) : undefined, [garment, removeBackground]);

  useEffect(() => {
    if (!productPhoto) return;
    let active = true;
    const request = ++garmentRequest.current;
    loadPhoto(productPhoto).then((photo) => {
      if (active && request === garmentRequest.current) setGarment(photo);
    }, () => {
      if (active && request === garmentRequest.current) setError("The product photo could not be loaded. Choose a garment photo.");
    });
    return () => { active = false; };
  }, [productPhoto]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !person) return;
    const ratio = Math.min(1, 900 / Math.max(person.naturalWidth, person.naturalHeight));
    canvas.width = Math.max(1, Math.round(person.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(person.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(person, 0, 0, canvas.width, canvas.height);
    if (!layer) return;
    const width = canvas.width * position.scale / 100;
    const height = width * layer.height / layer.width;
    context.save();
    context.translate(canvas.width * position.horizontal / 100, canvas.height * position.vertical / 100);
    context.rotate(position.rotation * Math.PI / 180);
    context.drawImage(layer, -width / 2, -height / 2, width, height);
    context.restore();
  }, [person, layer, position]);

  async function upload(file: File | undefined, type: "person" | "garment") {
    if (!file) return;
    const current = type === "person" ? personRequest : garmentRequest;
    const request = ++current.current;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5_000_000) {
      setError("Choose a JPEG, PNG or WebP photo up to 5 MB.");
      return;
    }
    const source = URL.createObjectURL(file);
    try {
      const image = await loadPhoto(source);
      if (request !== current.current) return;
      if (type === "person") setPerson(image);
      else setGarment(image);
    } catch (error) {
      if (request === current.current) setError(error instanceof Error ? error.message : "Could not open the photo.");
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  function download() {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "nexashop-try-on.png";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  return (
    <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-label="Try-on preview" className="grid min-h-72 place-items-center rounded-2xl border border-white/15 bg-[#222c1e] p-4">
        {person ? <canvas ref={canvasRef} className="max-h-[70vh] max-w-full rounded-xl object-contain" aria-label="Your clothing overlay preview" />
          : <p className="text-[#d3d7c7]">Choose your photo to start the preview.</p>}
      </section>
      <div className="grid content-start gap-4 rounded-2xl border border-white/15 p-5">
        <label>Your photo<input type="file" accept="image/jpeg,image/png,image/webp" className={fieldClass}
          onChange={(event) => void upload(event.target.files?.[0], "person")} /></label>
        <label>{productPhoto ? "Use another garment photo" : "Garment photo"}<input type="file" accept="image/jpeg,image/png,image/webp" className={fieldClass}
          onChange={(event) => void upload(event.target.files?.[0], "garment")} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removeBackground}
          onChange={(event) => setRemoveBackground(event.target.checked)} /> Remove light background from garment</label>
        {error && <p role="alert" className="text-[#ffc3ae]">{error}</p>}
        {person && garment && (
          <fieldset className="grid gap-4">
            <legend className="mb-3 font-semibold">Adjust garment</legend>
            {([["horizontal", "Left / right", 0, 100], ["vertical", "Up / down", 0, 100],
              ["scale", "Scale", 10, 150], ["rotation", "Rotation", -45, 45]] as const).map(([key, label, min, max]) => (
              <label key={key} className="grid gap-2 text-sm">
                <span className="flex justify-between">{label}<span>{position[key]}</span></span>
                <input type="range" min={min} max={max} value={position[key]}
                  onChange={(event) => setPosition((previous) => ({ ...previous, [key]: Number(event.target.value) }))} />
              </label>
            ))}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={download} className={buttonClass}>Download preview</button>
              <button type="button" onClick={() => setPosition(initialPosition)} className={secondaryClass}>Reset fit</button>
            </div>
          </fieldset>
        )}
      </div>
    </div>
  );
}
