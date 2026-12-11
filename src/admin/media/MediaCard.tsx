import { Link } from "@tanstack/react-router";
import { useRef } from "react";

import { Menu } from "@/admin/components/ui";
import { formatDate } from "@/blog/utils/date";
import { fileSize, places, roles, usedText } from "./format";
import { assetThumb, type LibraryAsset } from "./MediaPicker";

export function UsedBy({ asset }: { asset: LibraryAsset }) {
  const used = places(asset);
  if (!used.length) return <>—</>;
  return (
    <span>
      {used.map((u, i) => (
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

export type CardAction = "preview" | "rename" | "alt" | "replace" | "copy" | "delete";

export function MediaCard({
  asset,
  selected,
  busy,
  onSelected,
  onAction,
}: {
  asset: LibraryAsset;
  selected: boolean;
  busy: boolean;
  onSelected: (selected: boolean) => void;
  /** `opener` gets the focus back when a dialog closes. */
  onAction: (action: CardAction, opener: HTMLElement | null) => void;
}) {
  const card = useRef<HTMLLIElement>(null);
  const trigger = () => card.current?.querySelector<HTMLElement>("[aria-haspopup]") ?? null;
  const isImage = asset.mime.startsWith("image/");
  const format = asset.mime.split("/")[1];

  const item = (label: string, action: CardAction, extra: object = {}) => ({
    label,
    onSelect: () => {
      const button = trigger();
      button?.focus();
      onAction(action, button);
    },
    ...extra,
  });

  return (
    <li
      ref={card}
      className="gm-card"
      data-selected={selected}
      // The menu closes itself on Escape; this keeps the focus on its button.
      onKeyDown={(e) => {
        if (e.key === "Escape" && (e.target as HTMLElement).role === "menuitem") trigger()?.focus();
      }}
    >
      <button
        type="button"
        className="gm-open"
        aria-label={`Preview ${asset.filename}`}
        onClick={(e) => onAction("preview", e.currentTarget)}
      >
        {isImage ? (
          <img src={assetThumb(asset)} alt="" loading="lazy" />
        ) : (
          <span className="gm-type">{format}</span>
        )}
      </button>
      <label className="gm-check">
        <input
          type="checkbox"
          aria-label={`Select ${asset.filename}`}
          checked={selected}
          onChange={(e) => onSelected(e.target.checked)}
        />
      </label>
      <Menu
        label={`Actions for ${asset.filename}`}
        items={[
          item("Preview", "preview"),
          item("Rename", "rename"),
          item("Edit alt text", "alt"),
          item(isImage ? "Replace image" : "Replace file", "replace", { disabled: busy }),
          item("Copy URL", "copy"),
          item("Delete", "delete", { danger: true, disabled: busy }),
        ]}
      />
      <div className="gm-body">
        <p className="gm-name" title={asset.filename}>
          {asset.filename}
        </p>
        <p>
          <span className="gm-format">{format}</span> · {fileSize(asset.sizeBytes)}
        </p>
        <p>{asset.width ? `${asset.width} × ${asset.height}` : "—"}</p>
        {asset.alt ? (
          <p title={asset.alt}>Alt: {asset.alt}</p>
        ) : (
          <p className={isImage ? "gm-missing" : undefined}>No alt text</p>
        )}
        <p className="gm-used">{usedText(asset)}</p>
        <details>
          <summary>Details</summary>
          <dl>
            <dt>Uploaded</dt>
            <dd>{formatDate(asset.createdAt)}</dd>
            <dt>Used by</dt>
            <dd>
              <UsedBy asset={asset} />
            </dd>
            <dt>Role</dt>
            <dd>{roles(asset)}</dd>
          </dl>
        </details>
      </div>
    </li>
  );
}
