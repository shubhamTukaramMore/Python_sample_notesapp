module.exports = {
  apps: [
    {
      name: "notes-backend",
      cwd: "./backend",
      script: "./venv/bin/gunicorn",
      interpreter: "none",
      args: "--bind 127.0.0.1:5000 --workers 2 --timeout 60 app:app",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      env: {
        DB_HOST: "localhost",
        DB_PORT: "3306",
        DB_USER: "root",
        DB_PASSWORD: "your_mysql_password",
        DB_NAME: "notes_app",
        HOST: "127.0.0.1",
        PORT: "5000"
      }
    }
  ]
};