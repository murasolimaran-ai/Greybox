/** Media Library extras: rename a file, per-article alt text and WebP quality. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { Field } from "@/admin/components/ui";
import {
  assetArticles,
  renameMedia,
  setArticleAlt,
  type ArticleAlt,
} from "@/admin/server/media.functions";
import { LANGUAGE_NAMES } from "@/blog/types";
import type { LibraryAsset } from "./MediaPicker";

export function RenameFile({ asset, onRenamed }: { asset: LibraryAsset; onRenamed: () => void }) {
  const file = asset.path.split("/").pop() ?? "";
  const ext = file.slice(file.lastIndexOf(".") + 1);
  const [name, setName] = useState(file.slice(0, -ext.length - 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const rename = async () => {
    const question =
      "Rename this file? Every article that uses it is updated. " +
      "Old links elsewhere (shared posts, emails already sent) will stop showing the picture.";
    if (!confirm(question)) return;
    setBusy(true);
    setError("");
    try {
      await renameMedia({ data: { assetId: asset.id, name } });
      onRenamed();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Field label="File name" hint={error || `Ends with .${ext}. Use words that describe it.`}>
      <span className="ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 320 }}
          maxLength={100}
          value={name}
          aria-label="File name"
          onChange={(e) => setName(e.target.value)}
        />
        <button type="button" className="ga-btn" disabled={busy || !name.trim()} onClick={rename}>
          {busy ? "Renaming…" : "Rename"}
        </button>
      </span>
    </Field>
  );
}

function ArticleRow({ assetId, article }: { assetId: string; article: ArticleAlt }) {
  const [alt, setAlt] = useState(article.alt);
  const [message, setMessage] = useState("");
  const live = article.status === "published" || article.status === "scheduled";

  const save = async () => {
    if (live && !confirm("This article is public. The new alt text shows at once. Continue?")) {
      return;
    }
    try {
      await setArticleAlt({ data: { assetId, translationId: article.translationId, alt } });
      setMessage("Saved");
    } catch (e) {
      setMessage(errorText(e));
    }
  };

  return (
    <Field
      label={`${article.title || "Untitled"} · ${LANGUAGE_NAMES[article.language]} · ${article.status}`}
      hint={message || "Empty uses the library alt text above"}
    >
      <span className="ga-actions">
        <input
          className="ga-input"
          style={{ flex: 1 }}
          maxLength={300}
          value={alt}
          aria-label={`Alt text in ${article.title || "Untitled"}`}
          onChange={(e) => setAlt(e.target.value)}
        />
        <button type="button" className="ga-btn ga-small" onClick={save}>
          Save
        </button>
      </span>
    </Field>
  );
}

export function ArticleAlts({
  asset,
  onPublished,
}: {
  asset: LibraryAsset;
  onPublished: (any: boolean) => void;
}) {
  const query = useQuery({
    queryKey: ["admin", "asset-articles", asset.id],
    queryFn: () => assetArticles({ data: { assetId: asset.id } }),
    gcTime: 0,
  });
  const published = Boolean(
    query.data?.some((a) => a.status === "published" || a.status === "scheduled"),
  );
  useEffect(() => onPublished(published), [published, onPublished]);

  if (!query.data?.length) return null;
  return (
    <section className="ga-alts" style={{ marginTop: 14 }}>
      <h3>Alt text in each article</h3>
      {query.data.map((article) => (
        <ArticleRow key={article.translationId} assetId={asset.id} article={article} />
      ))}
    </section>
  );
}

export function QualitySetting() {
  const query = useAdmin<{ quality: number }>("admin_image_settings");
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const client = useQueryClient();

  const save = async () => {
    try {
      await callAdmin("admin_save_image_settings", { p_quality: Number(value) });
      await client.invalidateQueries({ queryKey: ["admin", "admin_image_settings"] });
      setValue("");
      setMessage("Saved. It applies to new uploads.");
    } catch (e) {
      setMessage(errorText(e));
    }
  };

  return (
    <div className="ga-card ga-actions">
      <label className="ga-actions">
        <span>WebP quality for new pictures (60–95)</span>
        <input
          className="ga-input"
          style={{ width: 90 }}
          type="number"
          min={60}
          max={95}
          value={value || String(query.data?.quality ?? "")}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button type="button" className="ga-btn ga-small" disabled={!value} onClick={save}>
        Save quality
      </button>
      <span role="status" className="ga-muted">
        {message}
      </span>
    </div>
  );
}
