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
```

Set `DB_PASSWORD` and, if needed, the other database variables in `ecosystem.config.js`. This project uses the ecosystem file as its single environment configuration when deployed with PM2.

Start locally:
```bash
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

## Production deployment with PM2 and Nginx

1. Update the `env` values in `ecosystem.config.js` with your real MySQL credentials.
2. Start the Flask API:

```bash
python -m pip install -r backend/requirements.txt
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

3. Build the React application:

```bash
cd frontend
npm install
npm run build
```

4. Copy the built frontend and Nginx configuration to your Linux server:

```bash
sudo mkdir -p /var/www/notes-app
sudo cp -a frontend/dist /var/www/notes-app/frontend/
sudo cp nginx.conf /etc/nginx/sites-available/notes-app
sudo ln -s /etc/nginx/sites-available/notes-app /etc/nginx/sites-enabled/notes-app
```

5. Replace `your-domain.com` in `/etc/nginx/sites-available/notes-app` with your domain and update the `/var/www` path if it differs.
6. Validate and reload Nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Nginx serves `frontend/dist` for the page and proxies every `/api/` request to Flask at `127.0.0.1:5000`.

Verify the deployment:

```bash
curl http://localhost/api/health
curl http://localhost/api/notes
pm2 status
```

## Troubleshooting
- **"Can't reach the server"** in the app: the Flask backend isn't running, or isn't on port 5000.
- **Access denied for user 'root'**: wrong `DB_PASSWORD` in `backend/.env`.
- **Can't connect to MySQL server**: start the MySQL service.
