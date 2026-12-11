import { SUPABASE_URL } from "@/blog/config/env";
import type { Asset } from "@/blog/types";

export const mediaUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/blog-media/${path.split("/").map(encodeURIComponent).join("/")}`;

/** src, srcset and sizing attributes for an uploaded image. */
export function imageProps(asset: Asset, sizes: string) {
  const variants = [...asset.variants].sort((a, b) => a.w - b.w);
  return {
    src: mediaUrl(variants.at(-1)?.path ?? asset.path),
    ...(variants.length
      ? { srcSet: variants.map((v) => `${mediaUrl(v.path)} ${v.w}w`).join(", "), sizes }
      : {}),
    ...(asset.width && asset.height ? { width: asset.width, height: asset.height } : {}),
    alt: asset.alt,
    style: { objectPosition: `${asset.focalX * 100}% ${asset.focalY * 100}%` },
  };
}
