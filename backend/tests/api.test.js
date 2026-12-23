// Automated API tests (Node built-in test runner). Uses an in-memory store
// so the tests run in CI without a database.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

function memoryStore() {
  let tasks = [];
  let nextId = 1;
  return {
    async ping() { return { db: 'memory', now: new Date().toISOString() }; },
    async list() { return [...tasks].reverse(); },
    async get(id) { return tasks.find((t) => t.id === id) || null; },
    async create(t) { const task = { id: nextId++, ...t, created_at: new Date().toISOString() }; tasks.push(task); return task; },
    async update(id, f) {
      const t = tasks.find((x) => x.id === id);
      if (!t) return null;
      Object.keys(f).forEach((k) => { if (f[k] !== undefined) t[k] = f[k]; });
      return t;
    },
    async remove(id) { const n = tasks.length; tasks = tasks.filter((t) => t.id !== id); return tasks.length < n; },
    async stats() {
      const c = {};
      tasks.forEach((t) => { c[t.status] = (c[t.status] || 0) + 1; });
      return Object.entries(c).map(([status, count]) => ({ status, count }));
    },
  };
}

let server;
let base;

before(async () => {
  server = createApp(memoryStore()).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => server.close());

test('GET /api/health reports database connected', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.status, 'ok');
  assert.strictEqual(body.database, 'connected');
});

test('POST /api/tasks creates a task with defaults', async () => {
  const res = await fetch(`${base}/tasks`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Write Dockerfiles' }),
  });
  assert.strictEqual(res.status, 201);
  const t = await res.json();
  assert.strictEqual(t.title, 'Write Dockerfiles');
  assert.strictEqual(t.status, 'todo');
  assert.strictEqual(t.priority, 'medium');
});

test('POST /api/tasks rejects an empty title', async () => {
  const res = await fetch(`${base}/tasks`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '   ' }),
  });
  assert.strictEqual(res.status, 400);
});

test('POST /api/tasks rejects an invalid status', async () => {
  const res = await fetch(`${base}/tasks`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'x', status: 'blocked' }),
  });
  assert.strictEqual(res.status, 400);
});

test('PUT /api/tasks/:id moves a task to done', async () => {
  const res = await fetch(`${base}/tasks/1`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'done' }),
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).status, 'done');
});

test('GET /api/tasks/stats counts tasks per column', async () => {
  const res = await fetch(`${base}/tasks/stats`);
  const s = await res.json();
  assert.deepStrictEqual(s, { todo: 0, 'in-progress': 0, done: 1 });
});

test('DELETE /api/tasks/:id removes the task, then 404', async () => {
  assert.strictEqual((await fetch(`${base}/tasks/1`, { method: 'DELETE' })).status, 204);
  assert.strictEqual((await fetch(`${base}/tasks/1`)).status, 404);
});
