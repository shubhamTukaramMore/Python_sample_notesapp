"""
Notes App - Flask API backed by MySQL.

Endpoints:
  GET    /api/notes          -> list all notes
  POST   /api/notes          -> create a note   {title, content, priority}
  PUT    /api/notes/<id>     -> update a note   {title?, content?, priority?, completed?}
  DELETE /api/notes/<id>     -> delete a note
"""
import os

import mysql.connector
from flask import Flask, jsonify, request
from flask_cors import CORS
from mysql.connector import pooling

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
}
DB_NAME = os.getenv("DB_NAME", "notes_app")
VALID_PRIORITIES = {"low", "medium", "high"}

app = Flask(__name__)
CORS(app)


def init_db():
    """Create the database and table automatically if they don't exist."""
    conn = mysql.connector.connect(**DB_CONFIG)
    cur = conn.cursor()
    cur.execute(f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}`")
    cur.execute(f"USE `{DB_NAME}`")
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS notes (
            id          INT AUTO_INCREMENT PRIMARY KEY,
            title       VARCHAR(255) NOT NULL,
            content     TEXT,
            priority    ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
            completed   BOOLEAN NOT NULL DEFAULT FALSE,
            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
        """
    )
    conn.commit()
    cur.close()
    conn.close()


init_db()
pool = pooling.MySQLConnectionPool(
    pool_name="notes_pool", pool_size=5, database=DB_NAME, **DB_CONFIG
)


def serialize(row):
    row["completed"] = bool(row["completed"])
    for key in ("created_at", "updated_at"):
        if row.get(key):
            row[key] = row[key].isoformat()
    return row


def fetch_note(cur, note_id):
    cur.execute("SELECT * FROM notes WHERE id = %s", (note_id,))
    row = cur.fetchone()
    return serialize(row) if row else None


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.get("/api/notes")
def list_notes():
    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM notes ORDER BY completed ASC, created_at DESC")
    notes = [serialize(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(notes)


@app.post("/api/notes")
def create_note():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    content = (data.get("content") or "").strip()
    priority = data.get("priority", "medium")

    if not title:
        return jsonify({"error": "Title is required"}), 400
    if priority not in VALID_PRIORITIES:
        priority = "medium"

    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        "INSERT INTO notes (title, content, priority) VALUES (%s, %s, %s)",
        (title[:255], content, priority),
    )
    conn.commit()
    note = fetch_note(cur, cur.lastrowid)
    cur.close()
    conn.close()
    return jsonify(note), 201


@app.put("/api/notes/<int:note_id>")
def update_note(note_id):
    data = request.get_json(silent=True) or {}
    fields, values = [], []

    if "title" in data:
        title = (data["title"] or "").strip()
        if not title:
            return jsonify({"error": "Title cannot be empty"}), 400
        fields.append("title = %s")
        values.append(title[:255])
    if "content" in data:
        fields.append("content = %s")
        values.append((data["content"] or "").strip())
    if "priority" in data and data["priority"] in VALID_PRIORITIES:
        fields.append("priority = %s")
        values.append(data["priority"])
    if "completed" in data:
        fields.append("completed = %s")
        values.append(bool(data["completed"]))

    if not fields:
        return jsonify({"error": "Nothing to update"}), 400

    conn = pool.get_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        f"UPDATE notes SET {', '.join(fields)} WHERE id = %s", (*values, note_id)
    )
    conn.commit()
    note = fetch_note(cur, note_id)
    cur.close()
    conn.close()

    if not note:
        return jsonify({"error": "Note not found"}), 404
    return jsonify(note)


@app.delete("/api/notes/<int:note_id>")
def delete_note(note_id):
    conn = pool.get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM notes WHERE id = %s", (note_id,))
    conn.commit()
    deleted = cur.rowcount
    cur.close()
    conn.close()

    if not deleted:
        return jsonify({"error": "Note not found"}), 404
    return jsonify({"deleted": note_id})


if __name__ == "__main__":
    app.run(
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", 5000)),
        debug=False,
    )
