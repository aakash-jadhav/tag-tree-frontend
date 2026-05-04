import { useCallback, useEffect, useMemo, useState } from "react";
import TagView from "./components/TagView.jsx";
import * as api from "./api.js";
import { downloadTreeJsonFile, exportTreeJson, exportTreeObject, withNodeIds } from "./treeUtils.js";

function newClientId() {
  return crypto.randomUUID();
}

function defaultLocalTree() {
  return withNodeIds({
    name: "root",
    children: [
      {
        name: "child1",
        children: [
          { name: "child1-child1", data: "c1-c1 Hello" },
          { name: "child1-child2", data: "c1-c2 JS" },
        ],
      },
      { name: "child2", data: "c2 World" },
    ],
  });
}

export default function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const list = await api.fetchTrees();
      setRows((prev) => {
        const locals = prev.filter((r) => r.kind === "local");
        const saved = list.map((item) => ({
          kind: "saved",
          id: item.id,
          tree: withNodeIds(item.tree),
        }));
        return [...saved, ...locals];
      });
    } catch (e) {
      setError(e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addLocalTree = () => {
    setRows((prev) => [
      ...prev,
      { kind: "local", clientId: newClientId(), tree: defaultLocalTree() },
    ]);
  };

  const updateRowTree = (key, kind, updater) => {
    setRows((prev) =>
      prev.map((row) => {
        const match =
          kind === "saved" ? row.kind === "saved" && row.id === key : row.clientId === key;
        if (!match) return row;
        const nextTree = typeof updater === "function" ? updater(row.tree) : updater;
        return { ...row, tree: nextTree };
      }),
    );
  };

  const removeRow = (clientId) => {
    setRows((prev) => prev.filter((row) => !(row.kind === "local" && row.clientId === clientId)));
  };

  const handleCreate = async (row) => {
    setActionError(null);
    const key = row.kind === "saved" ? row.id : row.clientId;
    setBusyId(key);
    try {
      const created = await api.createTree(exportTreeObject(row.tree));
      setRows((prev) => {
        const withoutPromotedLocal = prev.filter(
          (r) => !(row.kind === "local" && r.kind === "local" && r.clientId === row.clientId),
        );
        const newRow = {
          kind: "saved",
          id: created.id,
          tree: withNodeIds(created.tree),
        };
        return [...withoutPromotedLocal, newRow];
      });
    } catch (e) {
      setActionError(e.message ?? String(e));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdate = async (row) => {
    if (row.kind !== "saved") return;
    setActionError(null);
    setBusyId(row.id);
    try {
      const updated = await api.updateTree(row.id, exportTreeObject(row.tree));
      updateRowTree(row.id, "saved", withNodeIds(updated.tree));
    } catch (e) {
      setActionError(e.message ?? String(e));
    } finally {
      setBusyId(null);
    }
  };

  const exportPreview = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      const k = row.kind === "saved" ? row.id : row.clientId;
      map.set(k, exportTreeJson(row.tree));
    }
    return map;
  }, [rows]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Nested Tags Tree
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            Edit recursive tags, export clean JSON, and sync with the FastAPI +
            PostgreSQL backend. Leaves hold <span className="font-mono text-slate-300">data</span>
            ; branches hold <span className="font-mono text-slate-300">children</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={load}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 shadow-sm transition hover:border-slate-500 hover:bg-slate-800"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={addLocalTree}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500"
          >
            New local tree
          </button>
        </div>
      </header>

      {loading && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-6 text-sm text-slate-300">
          Loading trees…
        </div>
      )}

      {!loading && error && (
        <div
          className="mb-6 rounded-xl border border-rose-900/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-100"
          role="alert"
        >
          <p className="font-medium">Could not load trees</p>
          <p className="mt-1 font-mono text-xs text-rose-200/90">{error}</p>
        </div>
      )}

      {actionError && (
        <div
          className="mb-6 rounded-xl border border-amber-900/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-100"
          role="status"
        >
          <p className="font-medium">Request failed</p>
          <p className="mt-1 font-mono text-xs text-amber-100/90">{actionError}</p>
        </div>
      )}

      {!loading && rows.length === 0 && !error && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-8 text-center text-sm text-slate-400">
          No trees yet. Add a local tree or run the backend seed script.
        </div>
      )}

      <div className="space-y-8">
        {rows.map((row) => {
          const key = row.kind === "saved" ? row.id : row.clientId;
          const kind = row.kind === "saved" ? "saved" : "local";
          const busy = busyId === key;
          const json = exportPreview.get(key) ?? exportTreeJson(row.tree);
          return (
            <section
              key={key}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900/80 to-slate-950 shadow-xl shadow-black/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {row.kind === "saved" ? "Saved tree" : "Local tree"}
                  </h2>
                  {row.kind === "saved" && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500">id: {row.id}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCreate(row)}
                    className="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-white disabled:opacity-50"
                  >
                    POST (create)
                  </button>
                  <button
                    type="button"
                    disabled={busy || row.kind !== "saved"}
                    onClick={() => handleUpdate(row)}
                    className="rounded-md border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-slate-400 hover:bg-slate-800 disabled:opacity-40"
                  >
                    PUT (update)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      downloadTreeJsonFile(
                        row.tree,
                        row.kind === "saved" ? `tree-${row.id}.json` : `tree-local-${row.clientId}.json`,
                      )
                    }
                    className="rounded-md border border-emerald-800/80 bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-600 hover:bg-emerald-900/50 disabled:opacity-50"
                  >
                    Export JSON file
                  </button>
                  {row.kind === "local" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => removeRow(row.clientId)}
                      className="rounded-md px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-950/50 disabled:opacity-50"
                    >
                      Discard
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-6 px-5 py-5 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Editor
                  </h3>
                  <TagView tag={row.tree} onChange={(next) => updateRowTree(key, kind, next)} />
                </div>
                <div className="min-h-0">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Export JSON
                  </h3>
                  <pre className="max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-slate-950/80 p-4 font-mono text-[11px] leading-relaxed text-emerald-100/90">
                    {json}
                  </pre>
                </div>
              </div>

              {busy && (
                <div className="border-t border-slate-800/80 px-5 py-2 text-xs text-slate-500">
                  Working…
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
