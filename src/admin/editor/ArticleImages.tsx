import { useAdmin } from "@/admin/components/api";
import { editImages, listImages, mediaPath, removeImage } from "@/blog/utils/images";

/** Every picture in the article, with its alt text. Edits go into the article HTML. */
export function ArticleImages({
  html,
  onChange,
}: {
  html: string;
  onChange: (html: string) => void;
}) {
  const images = listImages(html);
  const paths = [...new Set(images.flatMap((image) => mediaPath(image.src) ?? []))].sort();
  const library = useAdmin<Record<string, string>>(
    "admin_asset_alts",
    { p_paths: paths },
    { enabled: paths.length > 0 },
  );
  if (!images.length) return null;
  return (
    <section className="ga-images" aria-label="Images in this article">
      <h3>Images in this article ({images.length})</h3>
      <ul className="ga-list">
        {images.map((image, i) => {
          const path = mediaPath(image.src);
          const fallback = (path && library.data?.[path]) || "";
          const name = (path ?? image.src).split("/").pop() || `Image ${i + 1}`;
          return (
            <li key={i}>
              {image.src && <img src={image.src} alt="" loading="lazy" />}
              <label>
                <span className="ga-muted">{name}</span>
                <input
                  className="ga-input"
                  maxLength={300}
                  aria-label={`Alt text for ${name}`}
                  placeholder={fallback ? `From the library: ${fallback}` : "Describe this image"}
                  value={image.alt ?? ""}
                  onChange={(e) =>
                    onChange(editImages(html, (_, n) => (n === i ? { alt: e.target.value } : null)))
                  }
                />
              </label>
              <button
                type="button"
                className="ga-btn ga-small"
                onClick={() => {
                  if (
                    confirm("Remove this image from the article? The file stays in the library.")
                  ) {
                    onChange(removeImage(html, i));
                  }
                }}
              >
                Remove from article
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
