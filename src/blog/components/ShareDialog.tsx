import { Check, Link2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SOCIAL_NAMES, SocialIcon } from "./icons";

export function shareLinks(title: string, url: string) {
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  return [
    ["whatsapp", `https://wa.me/?text=${text}%20${link}`],
    ["facebook", `https://www.facebook.com/sharer/sharer.php?u=${link}`],
    ["x", `https://x.com/intent/post?text=${text}&url=${link}`],
    ["linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${link}`],
    ["reddit", `https://www.reddit.com/submit?url=${link}&title=${text}`],
  ] as const;
}

export function ShareDialog({
  title,
  url,
  onClose,
}: {
  title: string;
  url: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<boolean | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="gb-share"
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div>
        <header>
          <h2 id="share-title">Share This Article</h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X size={20} aria-hidden />
          </button>
        </header>
        <ul>
          {shareLinks(title, url).map(([name, href]) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer">
                <span data-net={name}>
                  <SocialIcon name={name} size={22} />
                </span>
                {SOCIAL_NAMES[name]}
              </a>
            </li>
          ))}
          <li>
            <button type="button" onClick={copy}>
              <span data-net="copy">
                {copied ? <Check size={22} aria-hidden /> : <Link2 size={22} aria-hidden />}
              </span>
              {copied ? "Copied" : "Copy Link"}
            </button>
          </li>
        </ul>
        <p role="status" className="gb-small">
          {copied === true && "Link copied."}
          {copied === false && `Could not copy. The link is ${url}`}
        </p>
      </div>
    </dialog>
  );
}
