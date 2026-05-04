/**
 * UI-only stable id for React keys (stripped before API export).
 */
export function withNodeIds(tag) {
  if (Array.isArray(tag.children)) {
    return {
      ...tag,
      _nid: tag._nid ?? crypto.randomUUID(),
      children: tag.children.map(withNodeIds),
    };
  }
  return {
    ...tag,
    _nid: tag._nid ?? crypto.randomUUID(),
  };
}

/** Public tree shape: only `name`, optional `data`, optional `children`. */
export function exportTag(tag) {
  const { name } = tag;
  if (Array.isArray(tag.children)) {
    return {
      name,
      children: tag.children.map(exportTag),
    };
  }
  return {
    name,
    data: tag.data ?? "",
  };
}

export function exportTreeObject(tag) {
  return exportTag(tag);
}

export function exportTreeJson(tag, space = 2) {
  return JSON.stringify(exportTag(tag), null, space);
}

/** Trigger a browser download of the tree as pretty-printed JSON (no UI-only fields). */
export function downloadTreeJsonFile(tag, filename = "tree.json") {
  const body = exportTreeJson(tag, 2);
  const blob = new Blob([body], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
