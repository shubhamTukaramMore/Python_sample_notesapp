# Notes App — React + Python (Flask) + MySQL

Type a task, press Enter, and it is saved to MySQL. You can mark notes done, edit them, delete them, set a priority, filter, and search.

## What you need
- Python 3.9+
- Node.js 18+
- MySQL 8 (running locally)

## 1. Backend (Flask + MySQL)
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate     macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env
# open .env and set DB_PASSWORD to your MySQL root password
python app.py
```
The `notes_app` database and the `notes` table are **created automatically** on first run
(`schema.sql` is there too if you want to create them by hand).
API runs at http://localhost:5000

## 2. Frontend (React + Vite)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 in your browser.

## Check it's in MySQL
```sql
USE notes_app;
SELECT * FROM notes;
```

## API
| Method | URL               | Body                                         |
|--------|-------------------|----------------------------------------------|
| GET    | /api/notes        | –                                            |
| POST   | /api/notes        | `{ "title", "content", "priority" }`         |
| PUT    | /api/notes/:id    | any of `title, content, priority, completed` |
| DELETE | /api/notes/:id    | –                                            |

## Troubleshooting
- **"Can't reach the server"** in the app: the Flask backend isn't running, or isn't on port 5000.
- **Access denied for user 'root'**: wrong `DB_PASSWORD` in `backend/.env`.
- **Can't connect to MySQL server**: start the MySQL service.
