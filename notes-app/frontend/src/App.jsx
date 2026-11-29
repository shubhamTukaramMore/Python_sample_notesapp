import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api.js";

const PRIORITIES = ["low", "medium", "high"];
const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "done", label: "Done" },
];

function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState("medium");
  const [saving, setSaving] = useState(false);

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const titleRef = useRef(null);

  useEffect(() => {
    api
      .list()
      .then(setNotes)
      .catch(() => setError("Can't reach the server. Is the Flask backend running on port 5000?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (filter === "active" && n.completed) return false;
      if (filter === "done" && !n.completed) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || (n.content || "").toLowerCase().includes(q);
    });
  }, [notes, filter, query]);

  const doneCount = notes.filter((n) => n.completed).length;
  const progress = notes.length ? Math.round((doneCount / notes.length) * 100) : 0;

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) {
      titleRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      const note = await api.create({ title, content, priority });
      setNotes((prev) => [note, ...prev]);
      setTitle("");
      setContent("");
      setPriority("medium");
      setToast("Saved to database ✓");
      titleRef.current?.focus();
    } catch (err) {
      setToast(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(note) {
    const optimistic = { ...note, completed: !note.completed };
    setNotes((prev) => prev.map((n) => (n.id === note.id ? optimistic : n)));
    try {
      const updated = await api.update(note.id, { completed: optimistic.completed });
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    } catch (err) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
      setToast(err.message);
    }
  }

  async function remove(note) {
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    try {
      await api.remove(note.id);
      setToast("Note deleted");
    } catch (err) {
      setNotes((prev) => [note, ...prev]);
      setToast(err.message);
    }
  }

  async function saveEdit(changes) {
    try {
      const updated = await api.update(editing.id, changes);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setEditing(null);
      setToast("Changes saved ✓");
    } catch (err) {
      setToast(err.message);
    }
  }

  return (
    <div className="page">
      <header className="masthead">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1>My Notebook</h1>
        </div>
        <div className="stats">
          <div className="ring" style={{ "--p": progress }}>
            <span>{progress}%</span>
          </div>
          <div>
            <strong>{doneCount}</strong> of <strong>{notes.length}</strong>
            <br />
            <small>tasks done</small>
          </div>
        </div>
      </header>

      <form className="composer" onSubmit={handleAdd}>
        <input
          ref={titleRef}
          className="composer-title"
          placeholder="What needs to be done?"
          value={title}
          maxLength={255}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <textarea
          className="composer-body"
          placeholder="Add details (optional)…"
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleAdd(e);
          }}
        />
        <div className="composer-footer">
          <PriorityPicker value={priority} onChange={setPriority} />
          <button className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Add note"}
            <kbd>↵</kbd>
          </button>
        </div>
      </form>

      <div className="toolbar">
        <div className="tabs">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={filter === f.key ? "tab active" : "tab"}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          className="search"
          placeholder="Search notes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {error && <div className="banner">{error}</div>}

      {loading ? (
        <div className="grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card skeleton" />
          ))}
        </div>
      ) : visible.length === 0 && !error ? (
        <div className="empty">
          <div className="empty-mark">✎</div>
          <p>{notes.length ? "Nothing matches here." : "Your notebook is empty. Write your first task above."}</p>
        </div>
      ) : (
        <div className="grid">
          {visible.map((note) => (
            <article
              key={note.id}
              className={`card prio-${note.priority} ${note.completed ? "done" : ""}`}
            >
              <div className="card-top">
                <button
                  className="check"
                  aria-label={note.completed ? "Mark as not done" : "Mark as done"}
                  onClick={() => toggle(note)}
                >
                  {note.completed && "✓"}
                </button>
                <h3>{note.title}</h3>
              </div>
              {note.content && <p className="card-body">{note.content}</p>}
              <footer className="card-footer">
                <span className={`pill pill-${note.priority}`}>{note.priority}</span>
                <span className="time">{timeAgo(note.created_at)}</span>
                <div className="actions">
                  <button onClick={() => setEditing(note)} aria-label="Edit">✎</button>
                  <button onClick={() => remove(note)} aria-label="Delete" className="danger">
                    🗑
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}

      {editing && <EditModal note={editing} onClose={() => setEditing(null)} onSave={saveEdit} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function PriorityPicker({ value, onChange }) {
  return (
    <div className="priority">
      {PRIORITIES.map((p) => (
        <button
          key={p}
          type="button"
          className={`prio-chip prio-chip-${p} ${value === p ? "selected" : ""}`}
          onClick={() => onChange(p)}
        >
          <span className="dot" />
          {p}
        </button>
      ))}
    </div>
  );
}

function EditModal({ note, onClose, onSave }) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content || "");
  const [priority, setPriority] = useState(note.priority);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form
        className="modal"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onSave({ title, content, priority });
        }}
      >
        <h2>Edit note</h2>
        <input className="composer-title" value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} autoFocus />
        <textarea className="composer-body" rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="composer-footer">
          <PriorityPicker value={priority} onChange={setPriority} />
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn-primary">Save</button>
          </div>
        </div>
      </form>
    </div>
  );
}
