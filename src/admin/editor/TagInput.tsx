import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";

import { callAdmin, errorText } from "@/admin/components/api";
import { Required } from "@/admin/components/ui";
import { LIMITS } from "@/blog/utils/rules";
import { MAX_TAGS, parseTags, tagKey, tagSlug } from "@/blog/utils/tags";

type Tag = { id: string; name: string; slug: string };
type Ensured = Tag & { created: boolean };

/** Type or paste many tags at once. New ones are created straight away. */
export function TagInput({
  value,
  tags,
  onAdd,
  onRemove,
  hold,
  error,
}: {
  value: string[];
  tags: Tag[];
  onAdd: (ids: string[]) => void;
  onRemove: (id: string) => void;
  hold: <T>(work: Promise<T>) => Promise<T>;
  error?: string | undefined;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(0);
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState<string[]>([]);
  const [made, setMade] = useState<Ensured[]>([]);
  // Tags still being saved also take up room.
  const adding = useRef(0);

  const known = new Map([...tags, ...made].map((t) => [t.id, t]));
  const isNew = new Set(made.filter((t) => t.created).map((t) => t.id));
  const chosen = value.flatMap((id) => known.get(id) ?? []);
  const typed = text.trim().toLowerCase();
  const matches = typed
    ? // Includes tags created just now, which the loaded list does not have yet.
      [...known.values()]
        .filter((t) => !value.includes(t.id) && t.name.toLowerCase().includes(typed))
        .slice(0, 8)
    : [];
  const show = open && matches.length > 0;

  const add = (names: string[]) => {
    setNote("");
    setFailed([]);
    const have = new Set(chosen.map((t) => tagKey(t.name)));
    let wanted = names.filter((name) => !have.has(tagKey(name)));
    const room = MAX_TAGS - value.length - adding.current;
    if (wanted.length > room) {
      const over = wanted.length - Math.max(room, 0);
      setNote(`An article can have ${MAX_TAGS} tags. Left out: ${over}.`);
      wanted = wanted.slice(0, Math.max(room, 0));
    }
    if (!wanted.length) return;
    setBusy((n) => n + 1);
    const sent = wanted.length;
    adding.current += sent;
    const work = callAdmin<Ensured[]>("admin_ensure_tags", {
      p_tags: wanted.map((name) => ({ name, slug: tagSlug(name) })),
    })
      .then((result) => {
        setMade((old) => [...old, ...result]);
        onAdd(result.map((t) => t.id));
      })
      .catch((e: unknown) => {
        setFailed(wanted);
        setNote(`Tags were not added. ${errorText(e)}`);
      })
      .finally(() => {
        adding.current -= sent;
        setBusy((n) => n - 1);
      });
    void hold(work);
  };

  const commit = (raw: string) => {
    add(parseTags(raw));
    setText("");
    setActive(-1);
  };

  const pick = (tag: Tag) => {
    add([tag.name]);
    setText("");
    setActive(-1);
  };

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (show && matches[active]) pick(matches[active]);
      else commit(text);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!show) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) =>
        i < 0 && step < 0 ? matches.length - 1 : (i + step + matches.length) % matches.length,
      );
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Backspace" && !text && chosen.length) {
      onRemove(chosen[chosen.length - 1]!.id);
    }
  };

  // A single-line box drops line breaks, so read the clipboard directly.
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!/[,;\t\r\n]/.test(pasted)) return;
    event.preventDefault();
    commit(`${text}${pasted}`);
  };

  return (
    <div className="ga-field" data-field="tags">
      <span id="ga-tags-label">
        Tags
        <Required />
      </span>
      <div className="ga-tags">
        {chosen.map((tag) => (
          <span key={tag.id} className="ga-chip">
            {tag.name}
            {isNew.has(tag.id) && <em>new</em>}
            <button
              type="button"
              aria-label={`Remove tag ${tag.name}`}
              onClick={() => onRemove(tag.id)}
            >
              ×
            </button>
          </span>
        ))}
        <input
          role="combobox"
          aria-labelledby="ga-tags-label"
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-expanded={show}
          aria-controls="ga-tag-list"
          aria-autocomplete="list"
          aria-activedescendant={show && active >= 0 ? `ga-tag-${active}` : undefined}
          autoComplete="off"
          placeholder={chosen.length ? "Add another tag" : "Type or paste: AI, Python, Docker"}
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            setOpen(true);
            setActive(-1);
            // A typed comma or semicolon finishes the tag before it.
            const last = Math.max(next.lastIndexOf(","), next.lastIndexOf(";"));
            if (last < 0) return setText(next);
            add(parseTags(next.slice(0, last)));
            setText(next.slice(last + 1).trimStart());
          }}
          onKeyDown={keys}
          onPaste={paste}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            if (text.trim()) commit(text);
          }}
        />
        {show && (
          <ul id="ga-tag-list" role="listbox" aria-label="Existing tags">
            {matches.map((tag, i) => (
              <li
                key={tag.id}
                id={`ga-tag-${i}`}
                role="option"
                aria-selected={i === active}
                // Chosen before the box loses focus.
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(tag);
                }}
              >
                {tag.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <small role="status">
        {busy > 0
          ? "Adding tags…"
          : note ||
            `${value.length}/${LIMITS.TAG_MAX} tags, at least ${LIMITS.TAG_MIN}. Separate with commas, semicolons or new lines.`}{" "}
        {failed.length > 0 && (
          <button type="button" className="ga-btn ga-small" onClick={() => add(failed)}>
            Retry
          </button>
        )}
      </small>
      {error && <small className="ga-error">{error}</small>}
    </div>
  );
}
