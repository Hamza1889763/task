// PostgreSQL data-access layer for TaskBoard
const { Pool } = require('pg');

function createPgStore() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'taskboard',
    password: process.env.DB_PASSWORD || 'taskboard123',
    database: process.env.DB_NAME || 'taskboard',
  });

  return {
    async ping() {
      const r = await pool.query('SELECT NOW() AS now, current_database() AS db');
      return r.rows[0];
    },
    async list() {
      const r = await pool.query('SELECT * FROM tasks ORDER BY created_at DESC, id DESC');
      return r.rows;
    },
    async get(id) {
      const r = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
      return r.rows[0] || null;
    },
    async create({ title, description, status, priority }) {
      const r = await pool.query(
        `INSERT INTO tasks (title, description, status, priority)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [title, description, status, priority]
      );
      return r.rows[0];
    },
    async update(id, fields) {
      const r = await pool.query(
        `UPDATE tasks SET
           title = COALESCE($2, title),
           description = COALESCE($3, description),
           status = COALESCE($4, status),
           priority = COALESCE($5, priority),
           updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id, fields.title, fields.description, fields.status, fields.priority]
      );
      return r.rows[0] || null;
    },
    async remove(id) {
      const r = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
      return r.rowCount > 0;
    },
    async stats() {
      const r = await pool.query('SELECT status, COUNT(*)::int AS count FROM tasks GROUP BY status');
      return r.rows;
    },
  };
}

module.exports = { createPgStore };
