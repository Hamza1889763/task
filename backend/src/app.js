// Express application factory. The data store is injected so the API can be
// unit-tested without a real database.
const express = require('express');
const cors = require('cors');

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

function validate(body, partial = false) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) errors.push('title is required');
    else if (body.title.length > 120) errors.push('title must be at most 120 characters');
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) errors.push(`status must be one of ${STATUSES.join(', ')}`);
  if (body.priority !== undefined && !PRIORITIES.includes(body.priority)) errors.push(`priority must be one of ${PRIORITIES.join(', ')}`);
  return errors;
}

function createApp(store) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Health check: proves backend -> database connectivity
  app.get('/api/health', async (req, res) => {
    try {
      const db = await store.ping();
      res.json({ status: 'ok', service: 'taskboard-backend', database: 'connected', dbName: db.db, dbTime: db.now, pod: process.env.HOSTNAME || 'local' });
    } catch (err) {
      res.status(503).json({ status: 'error', database: 'disconnected', error: err.message });
    }
  });

  app.get('/api/tasks', async (req, res, next) => {
    try { res.json(await store.list()); } catch (e) { next(e); }
  });

  app.get('/api/tasks/stats', async (req, res, next) => {
    try {
      const rows = await store.stats();
      const out = { todo: 0, 'in-progress': 0, done: 0 };
      rows.forEach((r) => { out[r.status] = Number(r.count); });
      res.json(out);
    } catch (e) { next(e); }
  });

  app.get('/api/tasks/:id', async (req, res, next) => {
    try {
      const t = await store.get(Number(req.params.id));
      if (!t) return res.status(404).json({ error: 'Task not found' });
      res.json(t);
    } catch (e) { next(e); }
  });

  app.post('/api/tasks', async (req, res, next) => {
    try {
      const errors = validate(req.body);
      if (errors.length) return res.status(400).json({ errors });
      const task = await store.create({
        title: req.body.title.trim(),
        description: (req.body.description || '').trim(),
        status: req.body.status || 'todo',
        priority: req.body.priority || 'medium',
      });
      res.status(201).json(task);
    } catch (e) { next(e); }
  });

  app.put('/api/tasks/:id', async (req, res, next) => {
    try {
      const errors = validate(req.body, true);
      if (errors.length) return res.status(400).json({ errors });
      const t = await store.update(Number(req.params.id), req.body);
      if (!t) return res.status(404).json({ error: 'Task not found' });
      res.json(t);
    } catch (e) { next(e); }
  });

  app.delete('/api/tasks/:id', async (req, res, next) => {
    try {
      const ok = await store.remove(Number(req.params.id));
      if (!ok) return res.status(404).json({ error: 'Task not found' });
      res.status(204).end();
    } catch (e) { next(e); }
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp, STATUSES, PRIORITIES };
