/** Wording shared by the media library cards and dialogs. */
import type { LibraryAsset } from "./MediaPicker";

export const ROLES: Record<string, string> = {
  featured: "Featured image",
  thumbnail: "Thumbnail",
  og: "Open Graph image",
  inline: "Inline image",
  author: "Author image",
  category: "Category image",
};

export const fileSize = (bytes: number) =>
  bytes < 1_048_576 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1_048_576).toFixed(1)} MB`;

export const roles = (asset: Pick<LibraryAsset, "usage">) =>
  [...new Set(asset.usage.map((u) => ROLES[u.kind]))].join(", ") || "Not used";

/** One entry per article, author or category, however many ways it uses the file. */
export const places = (asset: Pick<LibraryAsset, "usage">) => [
  ...new Map(asset.usage.map((u) => [u.id ?? `${u.kind}-${u.title}`, u])).values(),
];

export const usedText = (asset: Pick<LibraryAsset, "usage">) => {
  const count = places(asset).length;
  return count ? `Used in ${count}` : "Not used";
};

/** "2 images", or "2 files" when any of them is not an image. */
export const countText = (assets: Pick<LibraryAsset, "mime">[]) => {
  const noun = assets.every((a) => a.mime.startsWith("image/")) ? "image" : "file";
  return `${assets.length} ${noun}${assets.length === 1 ? "" : "s"}`;
};
