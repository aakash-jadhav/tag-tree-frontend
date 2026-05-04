const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

async function parseError(res) {
  const text = await res.text();
  try {
    const j = JSON.parse(text);
    return j.detail ?? JSON.stringify(j);
  } catch {
    return text || res.statusText;
  }
}

export async function fetchTrees() {
  const res = await fetch(`${BASE_URL}/trees`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function createTree(tree) {
  const res = await fetch(`${BASE_URL}/trees`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tree }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function updateTree(id, tree) {
  const res = await fetch(`${BASE_URL}/trees/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tree }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}
