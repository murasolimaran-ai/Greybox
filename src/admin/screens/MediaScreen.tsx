import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Load, PageHead, Pager } from "@/admin/components/ui";
import { DeleteDialog } from "@/admin/media/DeleteDialog";
import { countText, fileSize, ROLES, roles } from "@/admin/media/format";
import { ArticleAlts, QualitySetting, RenameFile } from "@/admin/media/LibraryTools";
import { MediaCard, UsedBy, type CardAction } from "@/admin/media/MediaCard";
import { AssetDetails, assetThumb, type LibraryAsset } from "@/admin/media/MediaPicker";
import { deleteMedia, replaceMedia, savingText, uploadMedia } from "@/admin/media/storage";
import { deleteManyMedia, type DeleteResult } from "@/admin/server/media.functions";
import { formatDate } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";

const ACCEPT = "image/*,.heic,.heif,video/mp4,video/webm,audio/mpeg,.pdf,.woff,.woff2,.ttf,.otf";

function Preview({ asset }: { asset: LibraryAsset }) {
  const url = mediaUrl(asset.path);
  if (asset.mime.startsWith("image/")) {
    // Pictures with a known size are shown by the focal point tool below.
    return asset.width ? null : <img className="gm-preview" src={assetThumb(asset)} alt="" />;
  }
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

/** A real button, so that choosing a file also works from the keyboard. */
function FileButton({
  label,
  many = false,
  busy,
  onFiles,
}: {
  label: string;
  many?: boolean;
  busy: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="ga-btn"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? "Working…" : label}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={label}
        multiple={many}
        accept={ACCEPT}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </>
  );
}

type Deleting = { assets: LibraryAsset[]; single: boolean };

export function MediaScreen() {
  const [filters, setFilters] = useState({ q: "", type: "", role: "", page: 1 });
  const [view, setView] = useState<{ asset: LibraryAsset; focus?: "name" | "alt" } | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [published, setPublished] = useState(false);
  const client = useQueryClient();
  const query = useAdmin<{ total: number; items: LibraryAsset[] }>("admin_media", { p: filters });
  const details = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<LibraryAsset | null>(null);

  const items = query.data?.items ?? [];
  const selected = items.filter((a) => picked.has(a.id));
  const asset = view?.asset;

  const reset = (next: typeof filters) => {
    setFilters(next);
    setPicked(new Set());
    setNote("");
    setError("");
  };
  const filter = (patch: Partial<typeof filters>) => reset({ ...filters, page: 1, ...patch });

  // Deleting the last files of the last page must not leave an empty page.
  const total = query.data?.total;
  useEffect(() => {
    if (total === undefined) return;
    const last = Math.max(1, Math.ceil(total / 24));
    if (filters.page > last) setFilters((f) => ({ ...f, page: last }));
  }, [total, filters.page]);

  // "Rename" and "Edit alt text" open the details with that field ready.
  useEffect(() => {
    if (!view?.focus) return;
    const field = view.focus === "name" ? '[aria-label="File name"]' : "[data-alt] input";
    details.current?.querySelector<HTMLInputElement>(field)?.focus();
  }, [view]);

  const refresh = () => client.invalidateQueries({ queryKey: ["admin", "admin_media"] });

  const unpick = (ids: string[]) =>
    setPicked((current) => new Set([...current].filter((id) => !ids.includes(id))));

  const restoreFocus = () => {
    const element = opener.current;
    requestAnimationFrame(() => element?.focus());
  };
  const closeView = () => {
    setView(null);
    restoreFocus();
  };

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
      await refresh();
    }
  };

  const replace = (target: LibraryAsset, file: File) => {
    if (!confirm("Replace this file everywhere it is used? Published articles change at once."))
      return;
    void work(async () => {
      await replaceMedia(target.id, file);
      unpick([target.id]);
      setView(null);
      setNote(`Replaced ${target.filename}.`);
    });
  };

  const copyUrl = async (target: LibraryAsset) => {
    setError("");
    setNote("");
    try {
      await navigator.clipboard.writeText(mediaUrl(target.path));
      setNote("File URL copied.");
    } catch {
      setError(`The URL could not be copied. It is ${mediaUrl(target.path)}`);
    }
  };

  const act = (target: LibraryAsset, action: CardAction, from: HTMLElement | null) => {
    opener.current = from;
    if (action === "copy") return void copyUrl(target);
    if (action === "replace") {
      replaceTarget.current = target;
      return replaceInput.current?.click();
    }
    if (action === "delete") return setDeleting({ assets: [target], single: true });
    setError("");
    setPublished(false);
    setView({
      asset: target,
      ...(action === "rename" ? { focus: "name" as const } : {}),
      ...(action === "alt" ? { focus: "alt" as const } : {}),
    });
  };

  const remove = async (ids: string[]): Promise<DeleteResult[]> => {
    setBusy(true);
    try {
      let results: DeleteResult[];
      if (deleting?.single) {
        await deleteMedia(ids[0]!);
        results = [{ id: ids[0]!, deleted: true }];
      } else {
        results = await deleteManyMedia({ data: { ids } });
      }
      unpick(results.filter((r) => r.deleted).map((r) => r.id));
      return results;
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const filtered = Boolean(filters.q || filters.type || filters.role);

  return (
    <div className="gm-root">
      <PageHead title="Media library">
        <FileButton
          label="Upload files"
          many
          busy={busy}
          onFiles={(files) =>
            void work(async () => {
              const savings: string[] = [];
              for (const file of files) {
                savings.push(savingText(file.name, await uploadMedia(file, file.name)));
              }
              setNote(savings.filter(Boolean).join(" · "));
            })
          }
        />
      </PageHead>

      <div className="ga-card ga-actions gm-filters">
        <input
          className="ga-input"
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
      <input
        ref={replaceInput}
        type="file"
        hidden
        aria-label="Replacement file"
        accept={ACCEPT}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file && replaceTarget.current) replace(replaceTarget.current, file);
        }}
      />

      <Load query={query}>
        {({ items, total }) =>
          items.length ? (
            <>
              <label className="ga-check">
                <input
                  type="checkbox"
                  checked={selected.length === items.length}
                  ref={(box) => {
                    if (box)
                      box.indeterminate = selected.length > 0 && selected.length < items.length;
                  }}
                  onChange={(e) =>
                    setPicked(new Set(e.target.checked ? items.map((a) => a.id) : []))
                  }
                />
                Select all on this page
              </label>
              <ul className="gm-grid" aria-label="Files">
                {items.map((a) => (
                  <MediaCard
                    key={a.id}
                    asset={a}
                    busy={busy}
                    selected={picked.has(a.id)}
                    onSelected={(on) =>
                      on ? setPicked((current) => new Set([...current, a.id])) : unpick([a.id])
                    }
                    onAction={(action, from) => act(a, action, from)}
                  />
                ))}
              </ul>
              <Pager
                page={filters.page}
                size={24}
                total={total}
                onPage={(page) => reset({ ...filters, page })}
              />
            </>
          ) : (
            <p className="ga-card ga-muted">
              {filtered ? "No files match." : "No files yet. Use Upload files to add one."}
            </p>
          )
        }
      </Load>

      {/* Stays in view at the bottom, however far down the chosen card is. */}
      <div className="gm-dock">
        {busy && !view && !deleting && (
          <p className="ga-info" role="status">
            Working…
          </p>
        )}
        {note && !view && (
          <div className="ga-info gm-note">
            <p role="status">{note}</p>
            <button type="button" className="ga-btn ga-small" onClick={() => setNote("")}>
              Dismiss
            </button>
          </div>
        )}
        {!view && <ErrorBox error={error} />}
        {selected.length > 0 && (
          <div className="gm-bar" role="toolbar" aria-label="Selected files">
            <strong role="status">{countText(selected)} selected</strong>
            <button
              type="button"
              className="ga-btn ga-danger"
              disabled={busy}
              onClick={(e) => {
                opener.current = e.currentTarget;
                setDeleting({ assets: selected, single: false });
              }}
            >
              Delete selected
            </button>
            <button type="button" className="ga-btn" onClick={() => setPicked(new Set())}>
              Deselect all
            </button>
          </div>
        )}
      </div>

      {deleting && (
        <DeleteDialog
          assets={deleting.assets}
          onDelete={remove}
          onClose={() => {
            setDeleting(null);
            restoreFocus();
          }}
        />
      )}

      {asset && (
        <Dialog title={asset.filename} onClose={closeView}>
          <div ref={details}>
            <ErrorBox error={error} />
            <Preview asset={asset} />
            <p className="ga-muted">
              {asset.mime.split("/")[1]} · {fileSize(asset.sizeBytes)}
              {asset.width ? ` · ${asset.width} × ${asset.height}` : ""} · Uploaded{" "}
              {formatDate(asset.createdAt)}
            </p>
            {asset.originalBytes ? (
              <p className="ga-muted">
                Converted from {asset.originalMime?.split("/")[1]}: {fileSize(asset.originalBytes)}{" "}
                → {fileSize(asset.sizeBytes)}
              </p>
            ) : null}
            <RenameFile
              key={`name-${asset.id}-${asset.path}`}
              asset={asset}
              onRenamed={() => {
                closeView();
                void client.invalidateQueries({ queryKey: ["admin"] });
              }}
            />
            <div data-alt>
              <AssetDetails
                key={asset.id}
                asset={asset}
                onSaved={() =>
                  void client.invalidateQueries({ queryKey: ["admin", "asset-articles"] })
                }
                warning={
                  published
                    ? "Published articles without their own alt text change at once. Continue?"
                    : ""
                }
              />
            </div>
            {asset.mime.startsWith("image/") && (
              <ArticleAlts key={`alts-${asset.id}`} asset={asset} onPublished={setPublished} />
            )}
            <p className="ga-muted" style={{ marginTop: 10 }}>
              {roles(asset)} · <UsedBy asset={asset} />
            </p>
            <div className="ga-actions" style={{ marginTop: 14 }}>
              <button type="button" className="ga-btn" onClick={() => void copyUrl(asset)}>
                Copy file URL
              </button>
              <FileButton
                label="Replace file"
                busy={busy}
                onFiles={([file]) => replace(asset, file!)}
              />
              <button
                type="button"
                className="ga-btn ga-danger"
                disabled={busy}
                onClick={() => {
                  if (!confirm("Delete this file for good?")) return;
                  void work(async () => {
                    await deleteMedia(asset.id);
                    unpick([asset.id]);
                    setView(null);
                  });
                }}
              >
                Delete file
              </button>
              {note && (
                <span className="ga-muted" role="status">
                  {note}
                </span>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
