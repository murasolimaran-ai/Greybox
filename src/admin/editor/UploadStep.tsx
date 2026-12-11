import { unzipSync } from "fflate";
import { useState } from "react";

import { errorText } from "@/admin/components/api";
import { ErrorBox, Field } from "@/admin/components/ui";
import { keepOriginal, savingText, uploadMedia } from "@/admin/media/storage";
import { mediaUrl } from "@/blog/utils/media";
import {
  analyzePackage,
  applyMapping,
  baseName,
  extension,
  LIMITS,
  MIME_TYPES,
  safePath,
  type Analysis,
} from "./package-assets";

type Package = {
  files: Map<string, Uint8Array<ArrayBuffer>>;
  htmlPaths: string[];
  htmlPath: string;
  analysis: Analysis;
  /** Referenced path to the package file that will satisfy it. */
  mapping: Record<string, string>;
};

const decoder = new TextDecoder();

function analyse(files: Package["files"], htmlPaths: string[], htmlPath: string): Package {
  const read = (path: string) => decoder.decode(files.get(path));
  const analysis = analyzePackage(htmlPath, read(htmlPath), [...files.keys()], read);
  return {
    files,
    htmlPaths,
    htmlPath,
    analysis,
    mapping: Object.fromEntries(analysis.references.map((r) => [r.path, r.match ?? ""])),
  };
}

async function unpack(file: File): Promise<Package> {
  if (file.size > LIMITS.totalBytes) throw new Error("The ZIP is larger than 50 MB.");
  let count = 0;
  let total = 0;
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    // Checked before extracting, so an oversized archive is refused early.
    filter: (entry) => {
      if (!safePath(entry.name)) return false;
      count += 1;
      total += entry.originalSize;
      if (count > LIMITS.files) throw new Error(`The ZIP has more than ${LIMITS.files} files.`);
      if (total > LIMITS.totalBytes) throw new Error("The ZIP unpacks to more than 50 MB.");
      return true;
    },
  });
  const files: Package["files"] = new Map();
  for (const [name, bytes] of Object.entries(entries)) {
    files.set(safePath(name)!, bytes as Uint8Array<ArrayBuffer>);
  }
  const htmlPaths = [...files.keys()]
    .filter((p) => /^html?$/.test(extension(p)))
    .sort((a, b) => a.split("/").length - b.split("/").length);
  const first = htmlPaths.find((p) => /(^|\/)index\.html?$/i.test(p)) ?? htmlPaths[0];
  if (!first) throw new Error("The ZIP has no HTML file.");
  return analyse(files, htmlPaths, first);
}

export function UploadStep({
  postId,
  html,
  css,
  onChange,
  hold,
}: {
  postId: string | null;
  /** Leaving the page waits for an upload to finish. */
  hold: <T>(work: Promise<T>) => Promise<T>;
  html: string;
  css: string;
  onChange: (patch: { sourceHtml?: string; sourceCss?: string }) => void;
}) {
  const [pack, setPack] = useState<Package | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const guard = async (work: () => Promise<void>) => {
    setError("");
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
      setStatus("");
    }
  };

  const pick = (
    accept: string,
    label: string,
    handle: (files: File[]) => Promise<void>,
    many = false,
  ) => (
    <label className="ga-btn">
      {label}
      <input
        type="file"
        hidden
        multiple={many}
        accept={accept}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void hold(guard(() => handle(files)));
        }}
      />
    </label>
  );

  const replaceOk = () => !html.trim() || confirm("Replace the current article HTML?");

  const importPackage = async () => {
    if (!pack || !replaceOk()) return;
    const read = (path: string) => decoder.decode(pack.files.get(path));
    const urls = new Map<string, string>();
    const uploaded = new Map<string, string>();
    const wanted = Object.entries(pack.mapping).filter(([, file]) => file);
    const savings: string[] = [];
    let done = 0;
    for (const [ref, file] of wanted) {
      setStatus(`Uploading and converting ${++done} of ${wanted.length}…`);
      if (!uploaded.has(file)) {
        const type = MIME_TYPES[extension(file)];
        if (!type) continue;
        const asset = await uploadMedia(
          new Blob([pack.files.get(file)!], { type }),
          baseName(file),
          postId,
        );
        uploaded.set(file, mediaUrl(asset.path));
        savings.push(savingText(baseName(file), asset));
      }
      urls.set(ref, uploaded.get(file)!);
    }
    const result = applyMapping(
      pack.htmlPath,
      read(pack.htmlPath),
      pack.analysis.stylesheets,
      read,
      urls,
    );
    onChange({ sourceHtml: result.html, sourceCss: result.css });
    setPack(null);
    setStatus(
      ["Package imported. It is saved with the draft.", ...savings.filter(Boolean)].join(" · "),
    );
  };

  const missing = pack ? pack.analysis.references.filter((r) => !pack.mapping[r.path]) : [];

  return (
    <>
      <div className="ga-actions" style={{ marginBottom: 12 }}>
        {pick(".zip", "Upload ZIP package", async ([file]) => {
          setStatus("Reading the package…");
          const next = await unpack(file!);
          await keepOriginal(file!);
          setPack(next);
          setStatus("");
        })}
        {pick(".html,.htm", "Upload HTML file", async ([file]) => {
          if (!replaceOk()) return;
          const text = await file!.text();
          await keepOriginal(file!);
          onChange({ sourceHtml: text });
          setStatus(`Loaded ${file!.name}.`);
        })}
        {pick(".css", "Upload CSS", async ([file]) => {
          onChange({ sourceCss: await file!.text() });
          setStatus(`Loaded ${file!.name}.`);
        })}
        {pick(
          "image/*,video/mp4,video/webm,audio/mpeg,.pdf,.woff,.woff2",
          "Upload images and media",
          async (files) => {
            let text = html;
            const savings: string[] = [];
            for (const [i, file] of files.entries()) {
              setStatus(`Uploading and converting ${i + 1} of ${files.length}…`);
              const asset = await uploadMedia(file, file.name, postId);
              savings.push(savingText(file.name, asset));
              const url = mediaUrl(asset.path);
              // Fill any reference to this file name that has no path of its own.
              text = text.split(`src="${file.name}"`).join(`src="${url}"`);
            }
            onChange({ sourceHtml: text });
            setStatus(["Uploaded to the media library.", ...savings.filter(Boolean)].join(" · "));
          },
          true,
        )}
      </div>
      <ErrorBox error={error} />
      {status && (
        <p className="ga-info" role="status">
          {status}
        </p>
      )}

      {pack && (
        <section className="ga-card">
          <h2>Asset mapping</h2>
          {pack.htmlPaths.length > 1 && (
            <Field label="Article HTML file">
              <select
                className="ga-input"
                value={pack.htmlPath}
                onChange={(e) => setPack(analyse(pack.files, pack.htmlPaths, e.target.value))}
              >
                {pack.htmlPaths.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
          )}
          <p className="ga-muted">
            {pack.files.size} files · {pack.analysis.references.length} references ·{" "}
            {pack.analysis.stylesheets.length} stylesheet(s)
          </p>
          {missing.length > 0 && (
            <p className="ga-info ga-warn">
              {missing.length} missing file(s). Choose a file below, or import and fix later.
            </p>
          )}
          {pack.analysis.duplicates.length > 0 && (
            <div className="ga-info ga-warn">
              Same file name in different folders (matched by full path):
              {pack.analysis.duplicates.map((d) => (
                <div key={d.name}>
                  {d.name}: {d.paths.join(", ")}
                </div>
              ))}
            </div>
          )}
          <ul className="ga-list">
            {pack.analysis.references.map((ref) => (
              <li key={ref.path}>
                <span style={{ wordBreak: "break-all" }}>
                  {ref.path}{" "}
                  <span
                    className="ga-badge"
                    data-status={pack.mapping[ref.path] ? "published" : ""}
                  >
                    {pack.mapping[ref.path] ? "matched" : "missing"}
                  </span>
                </span>
                <select
                  className="ga-input"
                  style={{ maxWidth: 320 }}
                  aria-label={`File for ${ref.path}`}
                  value={pack.mapping[ref.path]}
                  onChange={(e) =>
                    setPack({ ...pack, mapping: { ...pack.mapping, [ref.path]: e.target.value } })
                  }
                >
                  <option value="">Not mapped</option>
                  {[...pack.files.keys()]
                    .filter((p) => MIME_TYPES[extension(p)])
                    .map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                </select>
              </li>
            ))}
          </ul>
          <div className="ga-actions" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="ga-btn ga-primary"
              onClick={() => void hold(guard(importPackage))}
            >
              Upload files and import
            </button>
            <button type="button" className="ga-btn" onClick={() => setPack(null)}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <Field label="Article HTML" hint="Paste HTML here, or write it in the Editor step">
        <textarea
          className="ga-input"
          style={{
            minHeight: 220,
            fontFamily: "ui-monospace, Consolas, monospace",
            fontSize: "0.8rem",
          }}
          spellCheck={false}
          value={html}
          onChange={(e) => onChange({ sourceHtml: e.target.value })}
        />
      </Field>
      <Field label="Article CSS (optional)" hint="Applies only inside the article">
        <textarea
          className="ga-input"
          style={{
            minHeight: 110,
            fontFamily: "ui-monospace, Consolas, monospace",
            fontSize: "0.8rem",
          }}
          spellCheck={false}
          value={css}
          onChange={(e) => onChange({ sourceCss: e.target.value })}
        />
      </Field>
    </>
  );
}
