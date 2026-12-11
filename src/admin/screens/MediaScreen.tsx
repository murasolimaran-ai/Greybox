import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Load, PageHead, Pager } from "@/admin/components/ui";
import { ArticleAlts, QualitySetting, RenameFile } from "@/admin/media/LibraryTools";
import { AssetDetails, assetThumb, type LibraryAsset } from "@/admin/media/MediaPicker";
import { deleteMedia, replaceMedia, savingText, uploadMedia } from "@/admin/media/storage";
import { formatDate } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";

const ROLES: Record<string, string> = {
  featured: "Featured image",
  thumbnail: "Thumbnail",
  og: "Open Graph image",
  inline: "Inline image",
  author: "Author image",
  category: "Category image",
};

const ACCEPT = "image/*,.heic,.heif,video/mp4,video/webm,audio/mpeg,.pdf,.woff,.woff2,.ttf,.otf";

const size = (bytes: number) =>
  bytes < 1_048_576 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1_048_576).toFixed(1)} MB`;

const roles = (asset: LibraryAsset) =>
  [...new Set(asset.usage.map((u) => ROLES[u.kind]))].join(", ") || "Not used";

function UsedBy({ asset }: { asset: LibraryAsset }) {
  const places = [...new Map(asset.usage.map((u) => [u.id ?? `${u.kind}-${u.title}`, u])).values()];
  if (!places.length) return <>—</>;
  return (
    <span>
      {places.map((u, i) => (
        <span key={i}>
          {i > 0 && ", "}
          {u.id ? (
            <Link to="/admin/posts/$id/edit" params={{ id: u.id }}>
              {u.title || "Untitled"}
            </Link>
          ) : (
            u.title
          )}
        </span>
      ))}
    </span>
  );
}

function Preview({ asset }: { asset: LibraryAsset }) {
  const url = mediaUrl(asset.path);
  if (asset.mime.startsWith("image/")) return null;
  if (asset.mime.startsWith("video/"))
    return <video src={url} controls style={{ width: "100%" }} />;
  if (asset.mime.startsWith("audio/")) return <audio src={url} controls />;
  return (
    <p>
      <a href={url} target="_blank" rel="noopener">
        Open file
      </a>
    </p>
  );
}

export function MediaScreen() {
  const [filters, setFilters] = useState({ q: "", type: "", role: "", page: 1 });
  const [asset, setAsset] = useState<LibraryAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [published, setPublished] = useState(false);
  const client = useQueryClient();
  const query = useAdmin<{ total: number; items: LibraryAsset[] }>("admin_media", { p: filters });
  const filter = (patch: Partial<typeof filters>) => setFilters({ ...filters, page: 1, ...patch });

  const work = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await task();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      await client.invalidateQueries({ queryKey: ["admin", "admin_media"] });
    }
  };

  const filePicker = (label: string, many: boolean, onFiles: (files: File[]) => void) => (
    <label className="ga-btn">
      {busy ? "Working…" : label}
      <input
        type="file"
        hidden
        multiple={many}
        disabled={busy}
        accept={ACCEPT}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );

  return (
    <>
      <PageHead title="Media library">
        {filePicker("Upload files", true, (files) =>
          work(async () => {
            const savings: string[] = [];
            for (const file of files) {
              savings.push(savingText(file.name, await uploadMedia(file, file.name)));
            }
            setNote(savings.filter(Boolean).join(" · "));
          }),
        )}
      </PageHead>

      <div className="ga-card ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 260 }}
          type="search"
          placeholder="Search name or alt text"
          aria-label="Search name or alt text"
          value={filters.q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        <select
          className="ga-input ga-auto"
          aria-label="File type"
          value={filters.type}
          onChange={(e) => filter({ type: e.target.value })}
        >
          <option value="">All types</option>
          <option value="image">Images</option>
          <option value="other">Other files</option>
        </select>
        <select
          className="ga-input ga-auto"
          aria-label="Image role"
          value={filters.role}
          onChange={(e) => filter({ role: e.target.value })}
        >
          <option value="">Any use</option>
          {Object.entries(ROLES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value="unused">Not used</option>
        </select>
      </div>

      <QualitySetting />
      {note && (
        <p className="ga-info" role="status">
          {note}
        </p>
      )}
      {!asset && <ErrorBox error={error} />}
      <Load query={query}>
        {({ items, total }) =>
          items.length ? (
            <div className="ga-card ga-wide">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Type</th>
                    <th>Dimensions</th>
                    <th>Size</th>
                    <th>Uploaded</th>
                    <th>Used by</th>
                    <th>Role</th>
                    <th>Alt text</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((a) => (
                    <tr key={a.id}>
                      <td data-label="File">
                        <button
                          type="button"
                          className="ga-file-link"
                          onClick={() => {
                            setError("");
                            setPublished(false);
                            setAsset(a);
                          }}
                        >
                          {a.mime.startsWith("image/") ? (
                            <img className="ga-thumb" src={assetThumb(a)} alt="" loading="lazy" />
                          ) : (
                            <span className="ga-thumb" />
                          )}
                          <span>{a.filename}</span>
                        </button>
                      </td>
                      <td data-label="Type">{a.mime.split("/")[1]}</td>
                      <td data-label="Dimensions">{a.width ? `${a.width} × ${a.height}` : "—"}</td>
                      <td data-label="Size">{size(a.sizeBytes)}</td>
                      <td data-label="Uploaded">{formatDate(a.createdAt)}</td>
                      <td data-label="Used by">
                        <UsedBy asset={a} />
                      </td>
                      <td data-label="Role">{roles(a)}</td>
                      <td data-label="Alt text">{a.alt || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager
                page={filters.page}
                size={24}
                total={total}
                onPage={(page) => setFilters({ ...filters, page })}
              />
            </div>
          ) : (
            <p className="ga-card ga-muted">No files match.</p>
          )
        }
      </Load>

      {asset && (
        <Dialog title={asset.filename} onClose={() => setAsset(null)}>
          <ErrorBox error={error} />
          <Preview asset={asset} />
          {asset.originalBytes ? (
            <p className="ga-muted">
              Converted from {asset.originalMime?.split("/")[1]}: {size(asset.originalBytes)} →{" "}
              {size(asset.sizeBytes)}
            </p>
          ) : null}
          <RenameFile
            key={`name-${asset.id}-${asset.path}`}
            asset={asset}
            onRenamed={() => {
              setAsset(null);
              void client.invalidateQueries({ queryKey: ["admin"] });
            }}
          />
          <AssetDetails
            key={asset.id}
            asset={asset}
            onSaved={() => void client.invalidateQueries({ queryKey: ["admin", "asset-articles"] })}
            warning={
              published
                ? "Published articles without their own alt text change at once. Continue?"
                : ""
            }
          />
          {asset.mime.startsWith("image/") && (
            <ArticleAlts key={`alts-${asset.id}`} asset={asset} onPublished={setPublished} />
          )}
          <p className="ga-muted" style={{ marginTop: 10 }}>
            {roles(asset)} · <UsedBy asset={asset} />
          </p>
          <div className="ga-actions" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="ga-btn"
              onClick={() => void navigator.clipboard.writeText(mediaUrl(asset.path))}
            >
              Copy file URL
            </button>
            {filePicker("Replace file", false, ([file]) => {
              if (
                !confirm(
                  "Replace this file everywhere it is used? Published articles change at once.",
                )
              )
                return;
              void work(async () => {
                await replaceMedia(asset.id, file!);
                setAsset(null);
              });
            })}
            <button
              type="button"
              className="ga-btn ga-danger"
              disabled={busy}
              onClick={() => {
                if (!confirm("Delete this file for good?")) return;
                void work(async () => {
                  await deleteMedia(asset.id);
                  setAsset(null);
                });
              }}
            >
              Delete file
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
