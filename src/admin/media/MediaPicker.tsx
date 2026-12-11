import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Field, Load } from "@/admin/components/ui";
import type { Asset } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";
import { uploadMedia } from "./storage";

export type LibraryAsset = Asset & {
  mime: string;
  sizeBytes: number;
  filename: string;
  createdAt: string;
  usage: { kind: string; id: string | null; title: string }[];
};

export const assetThumb = (asset: Asset) => mediaUrl(asset.variants[0]?.path ?? asset.path);

/** Searchable, paged grid with upload. Used by the library page and the picker. */
export function MediaGrid({
  onSelect,
  postId = null,
}: {
  onSelect: (asset: LibraryAsset) => void;
  postId?: string | null;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const client = useQueryClient();
  const query = useAdmin<{ total: number; items: LibraryAsset[] }>("admin_media", {
    p: { q, page },
  });

  const upload = async (files: FileList | null) => {
    setBusy(true);
    setError("");
    try {
      for (const file of files ?? []) await uploadMedia(file, file.name, postId);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      void client.invalidateQueries({ queryKey: ["admin", "admin_media"] });
    }
  };

  return (
    <>
      <div className="ga-actions" style={{ marginBottom: 12 }}>
        <input
          className="ga-input"
          style={{ maxWidth: 280 }}
          type="search"
          placeholder="Search files"
          aria-label="Search files"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <label className="ga-btn ga-primary">
          {busy ? "Uploading…" : "Upload files"}
          <input
            type="file"
            multiple
            hidden
            disabled={busy}
            accept="image/*,video/mp4,video/webm,audio/mpeg,.pdf,.woff,.woff2,.ttf,.otf"
            onChange={(e) => {
              void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <ErrorBox error={error} />
      <Load query={query}>
        {({ items, total }) => (
          <>
            {!items.length && <p className="ga-muted">No files yet.</p>}
            <div className="ga-media">
              {items.map((asset) => (
                <button
                  type="button"
                  key={asset.id}
                  className="ga-tile"
                  onClick={() => onSelect(asset)}
                >
                  {asset.mime.startsWith("image/") ? (
                    <img src={assetThumb(asset)} alt={asset.alt} loading="lazy" />
                  ) : (
                    <span className="ga-file">{asset.mime.split("/")[1]}</span>
                  )}
                  <p>{asset.filename}</p>
                </button>
              ))}
            </div>
            {total > 24 && (
              <div className="ga-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="ga-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Newer
                </button>
                <button
                  type="button"
                  className="ga-btn"
                  disabled={page * 24 >= total}
                  onClick={() => setPage(page + 1)}
                >
                  Older
                </button>
              </div>
            )}
          </>
        )}
      </Load>
    </>
  );
}

export function AssetDetails({
  asset,
  onSaved,
}: {
  asset: Asset;
  onSaved: (asset: Asset) => void;
}) {
  const [form, setForm] = useState(asset);
  const [message, setMessage] = useState("");
  const client = useQueryClient();
  const set = (patch: Partial<Asset>) => setForm({ ...form, ...patch });

  const save = async () => {
    try {
      const { callAdmin } = await import("@/admin/components/api");
      const saved = await callAdmin<Asset>("admin_save_asset", { p: form });
      onSaved(saved);
      setMessage("Saved");
      void client.invalidateQueries({ queryKey: ["admin", "admin_media"] });
    } catch (e) {
      setMessage(errorText(e));
    }
  };

  return (
    <div>
      {asset.width ? (
        <>
          <div
            className="ga-focal"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const round = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
              set({
                focalX: round((e.clientX - box.left) / box.width),
                focalY: round((e.clientY - box.top) / box.height),
              });
            }}
          >
            <img src={assetThumb(asset)} alt="" />
            <span style={{ left: `${form.focalX * 100}%`, top: `${form.focalY * 100}%` }} />
          </div>
          <p className="ga-muted" style={{ marginBottom: 10 }}>
            {asset.width} × {asset.height}px · click the image to set the focal point
          </p>
        </>
      ) : null}
      <Field label="Alt text" hint="Describe the image for readers who cannot see it">
        <input
          className="ga-input"
          value={form.alt}
          onChange={(e) => set({ alt: e.target.value })}
        />
      </Field>
      <div className="ga-two">
        <Field label="Caption">
          <input
            className="ga-input"
            value={form.caption}
            onChange={(e) => set({ caption: e.target.value })}
          />
        </Field>
        <Field label="Credit / source">
          <input
            className="ga-input"
            value={form.credit}
            onChange={(e) => set({ credit: e.target.value })}
          />
        </Field>
      </div>
      <button type="button" className="ga-btn" onClick={save}>
        Save image details
      </button>{" "}
      <span role="status" className="ga-muted">
        {message}
      </span>
    </div>
  );
}

export function MediaPicker({
  title,
  postId,
  onPick,
  onClose,
}: {
  title: string;
  postId?: string | null;
  onPick: (asset: LibraryAsset) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <MediaGrid onSelect={onPick} postId={postId ?? null} />
    </Dialog>
  );
}
