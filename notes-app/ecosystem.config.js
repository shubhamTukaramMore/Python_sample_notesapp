module.exports = {
  apps: [
    {
      name: "notes-backend",
      cwd: "./backend",
      script: "app.py",
      interpreter: "python",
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