import { ArrowDown, ArrowUp, GripVertical, Plus, X } from "lucide-react";
import { useState } from "react";

import { Dialog } from "@/admin/components/ui";

export type PickItem = {
  id: string;
  title: string;
  sub?: string;
  image?: string | undefined;
  icon?: React.ReactNode;
};

const Picture = ({ item }: { item: PickItem }) =>
  item.image ? (
    <img className="ga-pick-image" src={item.image} alt="" />
  ) : (
    <span className="ga-pick-image" aria-hidden>
      {item.icon ?? item.title.slice(0, 1)}
    </span>
  );

/** An ordered list with a limit: drag or use the arrows, remove, add. */
export function PickList({
  ids,
  options,
  max,
  noun,
  onChange,
}: {
  ids: string[];
  options: PickItem[];
  max: number;
  noun: string;
  onChange: (ids: string[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const chosen = ids.map((id) => options.find((o) => o.id === id)).filter((o) => o !== undefined);
  const current = chosen.map((o) => o.id);
  const free = options.filter(
    (o) => !current.includes(o.id) && o.title.toLowerCase().includes(q.trim().toLowerCase()),
  );

  const move = (from: number, to: number) => {
    if (to < 0 || to >= current.length || from === to) return;
    const next = [...current];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };

  return (
    <>
      {chosen.length > 0 ? (
        <ol className="ga-picks">
          {chosen.map((item, i) => (
            <li
              key={item.id}
              draggable
              onDragStart={(e) => {
                setDragged(i);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", item.id);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragged !== null) move(dragged, i);
                setDragged(null);
              }}
            >
              <GripVertical size={18} aria-hidden className="ga-grip" />
              <Picture item={item} />
              <span className="ga-pick-text">
                <strong>{item.title}</strong>
                {item.sub && <span className="ga-muted">{item.sub}</span>}
              </span>
              <button
                type="button"
                className="ga-icon-btn"
                aria-label={`Move ${item.title} up`}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp size={16} aria-hidden />
              </button>
              <button
                type="button"
                className="ga-icon-btn"
                aria-label={`Move ${item.title} down`}
                disabled={i === chosen.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown size={16} aria-hidden />
              </button>
              <button
                type="button"
                className="ga-icon-btn ga-danger"
                aria-label={`Remove ${item.title}`}
                onClick={() => onChange(current.filter((id) => id !== item.id))}
              >
                <X size={17} aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="ga-muted" style={{ marginBottom: 10 }}>
          Nothing chosen.
        </p>
      )}
      <div className="ga-pick-foot">
        <button
          type="button"
          className="ga-btn"
          disabled={current.length >= max}
          onClick={() => {
            setQ("");
            setAdding(true);
          }}
        >
          <Plus size={16} aria-hidden /> Add {noun}
        </button>
        <span className="ga-muted">
          {current.length} / {max}
        </span>
      </div>
      {adding && (
        <Dialog title={`Add ${noun}`} onClose={() => setAdding(false)}>
          <input
            className="ga-input"
            type="search"
            placeholder="Search"
            aria-label="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          {free.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ga-choice"
              onClick={() => {
                onChange([...current, item.id]);
                setAdding(false);
              }}
            >
              <Picture item={item} />
              <span>
                <strong>{item.title}</strong>
                {item.sub && <span className="ga-muted"> · {item.sub}</span>}
              </span>
            </button>
          ))}
          {!free.length && <p className="ga-muted">Nothing else to choose.</p>}
        </Dialog>
      )}
    </>
  );
}
