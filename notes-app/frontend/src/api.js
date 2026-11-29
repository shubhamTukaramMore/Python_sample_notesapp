const BASE = "/api/notes";

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  list: () => request(BASE),
  create: (note) => request(BASE, { method: "POST", body: JSON.stringify(note) }),
  update: (id, changes) =>
    request(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(changes) }),
  remove: (id) => request(`${BASE}/${id}`, { method: "DELETE" }),
};
