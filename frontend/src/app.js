// TaskBoard frontend. All requests go to /api, which Nginx proxies to the backend.
const API = '/api';
const STATUSES = ['todo', 'in-progress', 'done'];
const NEXT = { todo: 'in-progress', 'in-progress': 'done' };
const PREV = { 'in-progress': 'todo', done: 'in-progress' };

const $ = (sel) => document.querySelector(sel);

async function api(path, options = {}) {
  const res = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok && res.status !== 204) {
    let msg = `HTTP ${res.status}`;
    try { const b = await res.json(); msg = (b.errors || [b.error]).join(', '); } catch (_) { /* ignore */ }
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function card(task) {
  const li = document.createElement('li');
  li.className = `card priority-${task.priority}`;
  li.dataset.id = task.id;
  li.innerHTML = `
    <div class="card-head">
      <span class="card-title">${escapeHtml(task.title)}</span>
      <span class="badge ${task.priority}">${task.priority}</span>
    </div>
    ${task.description ? `<p class="card-desc">${escapeHtml(task.description)}</p>` : ''}
    <div class="card-actions">
      ${PREV[task.status] ? '<button class="btn-move-back" title="Move back">◀</button>' : ''}
      ${NEXT[task.status] ? '<button class="btn-move" title="Move forward">▶</button>' : ''}
      <button class="btn-delete" title="Delete">✕</button>
    </div>`;
  const back = li.querySelector('.btn-move-back');
  const fwd = li.querySelector('.btn-move');
  if (back) back.onclick = () => moveTask(task.id, PREV[task.status]);
  if (fwd) fwd.onclick = () => moveTask(task.id, NEXT[task.status]);
  li.querySelector('.btn-delete').onclick = () => deleteTask(task.id);
  return li;
}

async function loadTasks() {
  const tasks = await api('/tasks');
  STATUSES.forEach((s) => {
    const col = document.getElementById(`col-${s}`);
    col.innerHTML = '';
    const items = tasks.filter((t) => t.status === s);
    items.forEach((t) => col.appendChild(card(t)));
    document.getElementById(`count-${s}`).textContent = items.length;
  });
}

async function moveTask(id, status) {
  await api(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
  await loadTasks();
}

async function deleteTask(id) {
  await api(`/tasks/${id}`, { method: 'DELETE' });
  await loadTasks();
}

async function checkHealth() {
  const el = $('#api-status');
  try {
    const h = await api('/health');
    el.textContent = `API online · DB ${h.database}`;
    el.className = 'api-status ok';
    $('#st-backend').textContent = `Online (${h.service})`;
    $('#st-database').textContent = h.database;
    $('#st-dbname').textContent = h.dbName;
    $('#st-dbtime').textContent = new Date(h.dbTime).toLocaleString();
    $('#st-pod').textContent = h.pod;
  } catch (e) {
    el.textContent = 'API offline';
    el.className = 'api-status down';
    $('#st-backend').textContent = 'Offline';
  }
}

$('#task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#form-error');
  err.textContent = '';
  const title = $('#task-title').value.trim();
  if (!title) { err.textContent = 'Task title is required.'; return; }
  try {
    await api('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title, description: $('#task-desc').value, priority: $('#task-priority').value }),
    });
    $('#task-form').reset();
    await loadTasks();
  } catch (ex) {
    err.textContent = ex.message;
  }
});

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    document.getElementById(`view-${btn.dataset.view}`).classList.remove('hidden');
    if (btn.dataset.view === 'about') checkHealth();
  });
});

checkHealth();
loadTasks().catch((e) => { $('#form-error').textContent = `Could not load tasks: ${e.message}`; });
