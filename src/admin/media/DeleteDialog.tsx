import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { errorText } from "@/admin/components/api";
import { Dialog, ErrorBox, Load } from "@/admin/components/ui";
import { checkDelete, type DeleteCheck, type DeleteResult } from "@/admin/server/media.functions";
import { countText } from "./format";
import type { LibraryAsset } from "./MediaPicker";

type Report = { done: DeleteResult[]; kept: DeleteCheck[] };

/** Shows what can and cannot be deleted, deletes the free files, then reports. */
export function DeleteDialog({
  assets,
  onDelete,
  onClose,
}: {
  assets: LibraryAsset[];
  onDelete: (ids: string[]) => Promise<DeleteResult[]>;
  onClose: () => void;
}) {
  const ids = assets.map((a) => a.id);
  const check = useQuery({
    queryKey: ["admin", "delete-check", ids],
    queryFn: () => checkDelete({ data: { ids } }),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const name = (id: string) => assets.find((a) => a.id === id)?.filename ?? id;

  const run = async (free: DeleteCheck[], kept: DeleteCheck[]) => {
    setBusy(true);
    setError("");
    try {
      setReport({ done: await onDelete(free.map((f) => f.id)), kept });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const blockedList = (blocked: DeleteCheck[]) =>
    blocked.length > 0 && (
      <>
        <h3>Cannot be deleted ({blocked.length})</h3>
        <ul>
          {blocked.map((b) => (
            <li key={b.id}>
              <strong>{b.filename}</strong>: {b.reason}
            </li>
          ))}
        </ul>
      </>
    );

  const result = ({ done, kept }: Report) => {
    const deleted = done.filter((r) => r.deleted);
    const failed = done.filter((r) => !r.deleted);
    return (
      <>
        <p role="status">
          Deleted {deleted.length} of {assets.length}.
        </p>
        {deleted.length > 0 && (
          <>
            <h3>Deleted ({deleted.length})</h3>
            <ul>
              {deleted.map((r) => (
                <li key={r.id}>
                  {name(r.id)}
                  {r.message ? `: ${r.message}` : ""}
                </li>
              ))}
            </ul>
          </>
        )}
        {failed.length > 0 && (
          <>
            <h3>Failed ({failed.length})</h3>
            <ul>
              {failed.map((r) => (
                <li key={r.id}>
                  <strong>{name(r.id)}</strong>: {r.message}
                </li>
              ))}
            </ul>
          </>
        )}
        {blockedList(kept)}
        <div className="ga-actions">
          <button type="button" className="ga-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </>
    );
  };

  return (
    <Dialog title={assets.length === 1 ? "Delete file" : "Delete files"} onClose={onClose}>
      <div className="gm-report">
        <ErrorBox error={error} />
        {report ? (
          result(report)
        ) : (
          <Load query={check}>
            {(rows) => {
              const free = rows.filter((r) => !r.blocked);
              const blocked = rows.filter((r) => r.blocked);
              const gone = assets.length - rows.length;
              const freeAssets = assets.filter((a) => free.some((f) => f.id === a.id));
              return (
                <>
                  <p>
                    {countText(assets)} selected: {free.length} can be deleted, {blocked.length}{" "}
                    blocked.
                  </p>
                  {gone > 0 && <p className="ga-muted">{gone} already deleted.</p>}
                  {free.length > 0 && (
                    <>
                      <h3>Will be deleted for good ({free.length})</h3>
                      <ul>
                        {free.map((f) => (
                          <li key={f.id}>{f.filename}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {blockedList(blocked)}
                  <div className="ga-actions">
                    <button
                      type="button"
                      className="ga-btn ga-danger"
                      disabled={busy || !free.length}
                      onClick={() => void run(free, blocked)}
                    >
                      {busy
                        ? "Deleting…"
                        : free.length
                          ? `Delete ${countText(freeAssets)}`
                          : "Nothing can be deleted"}
                    </button>
                    <button type="button" className="ga-btn" disabled={busy} onClick={onClose}>
                      Cancel
                    </button>
                  </div>
                </>
              );
            }}
          </Load>
        )}
      </div>
    </Dialog>
  );
}
