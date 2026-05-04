import { useEffect, useState } from "react";

function isBranch(tag) {
  return Array.isArray(tag.children);
}

export default function TagView({ tag, onChange, depth = 0 }) {
  const [collapsed, setCollapsed] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(tag.name);

  useEffect(() => {
    setNameDraft(tag.name);
  }, [tag.name]);

  const branch = isBranch(tag);

  const commitName = () => {
    const next = nameDraft.trim() || tag.name;
    if (next !== tag.name) {
      onChange({ ...tag, name: next });
    }
    setEditingName(false);
  };

  const handleDataChange = (value) => {
    onChange({ ...tag, data: value });
  };

  const addChild = () => {
    const newChild = {
      name: "New Child",
      data: "Data",
      _nid: crypto.randomUUID(),
    };
    if (branch) {
      onChange({
        ...tag,
        children: [...tag.children, newChild],
      });
      setCollapsed(false);
      return;
    }
    const { data: _d, children: _c, ...rest } = tag;
    onChange({
      ...rest,
      children: [newChild],
    });
    setCollapsed(false);
  };

  const updateChild = (index, nextChild) => {
    const nextChildren = tag.children.map((c, i) => (i === index ? nextChild : c));
    onChange({ ...tag, children: nextChildren });
  };

  const indentStyle = { marginLeft: depth === 0 ? 0 : 12 };

  return (
    <div
      className="rounded-lg border border-slate-800/80 bg-slate-900/40 py-2 pr-2 shadow-sm transition-colors hover:border-slate-700/90"
      style={indentStyle}
    >
      <div className="flex flex-wrap items-center gap-2 pl-2">
        {branch ? (
          <button
            type="button"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            {collapsed ? ">" : "v"}
          </button>
        ) : (
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-slate-500">
            ·
          </span>
        )}

        <div className="min-w-0 flex-1">
          {editingName ? (
            <input
              autoFocus
              className="w-full max-w-xs rounded-md border border-emerald-600/60 bg-slate-950 px-2 py-1 text-sm text-slate-100 outline-none ring-2 ring-emerald-500/30"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitName();
                }
                if (e.key === "Escape") {
                  setNameDraft(tag.name);
                  setEditingName(false);
                }
              }}
            />
          ) : (
            <button
              type="button"
              title="Click to rename"
              onClick={() => setEditingName(true)}
              className="truncate text-left text-sm font-semibold text-slate-100 underline decoration-slate-600 decoration-dotted underline-offset-4 hover:text-emerald-300"
            >
              {tag.name}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={addChild}
          className="shrink-0 rounded-md bg-emerald-600/90 px-2.5 py-1 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-500"
        >
          Add Child
        </button>
      </div>

      {!branch && (
        <div className="mt-2 pl-2">
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Data
          </label>
          <input
            className="w-full max-w-lg rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-0 transition focus:border-emerald-600/70 focus:ring-2 focus:ring-emerald-500/25"
            value={tag.data ?? ""}
            onChange={(e) => handleDataChange(e.target.value)}
          />
        </div>
      )}

      {branch && !collapsed && (
        <div className="mt-3 space-y-2 border-l border-emerald-500/15 pl-3 ml-1">
          {tag.children.map((child, index) => (
            <TagView
              key={child._nid ?? `${depth}-${index}`}
              tag={child}
              depth={depth + 1}
              onChange={(next) => updateChild(index, next)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
