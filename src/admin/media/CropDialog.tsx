import { useEffect, useRef, useState, type PointerEvent } from "react";

import { callAdmin, errorText } from "@/admin/components/api";
import { Dialog, ErrorBox, Field } from "@/admin/components/ui";
import type { Asset } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";
import { cropArea, outputSize } from "@/blog/utils/ratio";
import { uploadMedia } from "./storage";

const PREVIEW = { width: 640, height: 360 };

/** Cuts a 16:9 copy of an image. The original stays in the Media Library. */
export function CropDialog({
  asset,
  postId,
  onDone,
  onClose,
}: {
  asset: Asset;
  postId: string | null;
  onDone: (cropped: Asset) => void;
  onClose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = new Image();
    element.crossOrigin = "anonymous";
    element.onload = () => setImage(element);
    element.onerror = () => setError("The image could not be loaded.");
    element.src = mediaUrl(asset.path);
  }, [asset.path]);

  const size = image
    ? { width: image.naturalWidth || 1600, height: image.naturalHeight || 900 }
    : null;
  const crop = size ? cropArea(size.width, size.height, zoom, pan.x, pan.y) : null;

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !image || !crop) return;
    context.clearRect(0, 0, PREVIEW.width, PREVIEW.height);
    context.drawImage(
      image,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      PREVIEW.width,
      PREVIEW.height,
    );
  }, [image, crop]);

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current || !size || !crop) return;
    const scale = crop.width / event.currentTarget.clientWidth;
    const dx = (event.clientX - drag.current.x) * scale;
    const dy = (event.clientY - drag.current.y) * scale;
    drag.current = { x: event.clientX, y: event.clientY };
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    setPan((p) => ({
      x: size.width > crop.width ? clamp(p.x - dx / (size.width - crop.width)) : p.x,
      y: size.height > crop.height ? clamp(p.y - dy / (size.height - crop.height)) : p.y,
    }));
  };

  const save = async () => {
    if (!image || !crop) return;
    setBusy(true);
    setError("");
    try {
      const out = document.createElement("canvas");
      Object.assign(out, outputSize(crop.width));
      out
        .getContext("2d")!
        .drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, out.width, out.height);
      const blob = await new Promise<Blob | null>((done) => out.toBlob(done, "image/webp", 0.9));
      if (!blob) throw new Error("This browser could not create the cropped image.");
      const type = blob.type === "image/webp" ? "webp" : "png";
      const name = `${(asset.path.split("/").pop() ?? "image").replace(/\.[^.]+$/, "")}-16x9.${type}`;
      const saved = await uploadMedia(blob, name, postId);
      onDone(
        await callAdmin<Asset>("admin_save_asset", {
          p: { ...saved, alt: asset.alt, caption: asset.caption, credit: asset.credit },
        }),
      );
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const slider = (label: string, value: number, set: (n: number) => void, min = 0, max = 1) => (
    <Field label={label}>
      <input
        type="range"
        min={min}
        max={max}
        step="0.01"
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      />
    </Field>
  );

  return (
    <Dialog title="Crop to 16:9" onClose={onClose}>
      <ErrorBox error={error} />
      <p className="ga-muted" style={{ marginBottom: 10 }}>
        Card and header images are always 16:9. Drag the picture to choose what stays.
      </p>
      <canvas
        ref={canvas}
        width={PREVIEW.width}
        height={PREVIEW.height}
        className="ga-crop"
        aria-label="Cropped picture"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
      />
      <div className="ga-three">
        {slider("Zoom", zoom, setZoom, 1, 3)}
        {slider("Left to right", pan.x, (x) => setPan({ ...pan, x }))}
        {slider("Top to bottom", pan.y, (y) => setPan({ ...pan, y }))}
      </div>
      <button type="button" className="ga-btn ga-primary" disabled={!image || busy} onClick={save}>
        {busy ? "Saving…" : "Use this crop"}
      </button>
    </Dialog>
  );
}
