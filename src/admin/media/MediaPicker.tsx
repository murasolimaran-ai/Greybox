import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Field, Load } from "@/admin/components/ui";
import type { Asset } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";
import { saveAssetDetails } from "@/admin/server/media.functions";
import { savingText, uploadMedia } from "./storage";

export type LibraryAsset = Asset & {
  mime: string;
  sizeBytes: number;
  filename: string;
  originalMime: string | null;
  originalBytes: number | null;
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
  const [note, setNote] = useState("");
  const client = useQueryClient();
  const query = useAdmin<{ total: number; items: LibraryAsset[] }>("admin_media", {
    p: { q, page },
  });

  const upload = async (files: FileList | null) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const savings: string[] = [];
      for (const file of files ?? []) {
        savings.push(savingText(file.name, await uploadMedia(file, file.name, postId)));
      }
      setNote(savings.filter(Boolean).join(" · "));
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
          {busy ? "Uploading and converting…" : "Upload files"}
          <input
            type="file"
            multiple
            hidden
            disabled={busy}
            accept="image/*,.heic,.heif,video/mp4,video/webm,audio/mpeg,.pdf,.woff,.woff2,.ttf,.otf"
            onChange={(e) => {
              void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <ErrorBox error={error} />
      {note && (
        <p className="ga-info" role="status">
          {note}
        </p>
      )}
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
  warning = "",
}: {
  asset: Asset;
  onSaved: (asset: Asset) => void;
  /** Asked before an alt text change that visitors see at once. */
  warning?: string;
}) {
  const [savedAlt, setSavedAlt] = useState(asset.alt);
  const [form, setForm] = useState(asset);
  const [message, setMessage] = useState("");
  const client = useQueryClient();
  const set = (patch: Partial<Asset>) => setForm({ ...form, ...patch });

  const save = async () => {
    if (warning && form.alt !== savedAlt && !confirm(warning)) return;
    try {
      const { id, alt, caption, credit, focalX, focalY } = form;
      const saved = await saveAssetDetails({
        data: { id, alt, caption, credit, focalX: Number(focalX), focalY: Number(focalY) },
      });
      setSavedAlt(saved.alt);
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
