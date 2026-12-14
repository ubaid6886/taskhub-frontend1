import { useEffect, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [instanceHost, setInstanceHost] = useState('unknown');
  const [healthStatus, setHealthStatus] = useState('checking');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function refreshHealth() {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      const data = await res.json();
      setHealthStatus(data.status || (res.ok ? 'ok' : 'error'));
      if (data.hostname) setInstanceHost(data.hostname);
    } catch {
      setHealthStatus('unreachable');
    }
  }

  async function loadTasks() {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks`);
      if (!res.ok) throw new Error(`Failed to load tasks (${res.status})`);
      const data = await res.json();
      setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      if (data.hostname) setInstanceHost(data.hostname);
    } catch (err) {
      setError(err.message || 'Could not reach backend API');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
    refreshHealth();
    const timer = setInterval(refreshHealth, 4000);
    return () => clearInterval(timer);
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) throw new Error(`Create failed (${res.status})`);
      const data = await res.json();
      if (data.hostname) setInstanceHost(data.hostname);
      if (data.task) setTasks((prev) => [...prev, data.task]);
      setTitle('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(task) {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: !task.done }),
      });
      if (!res.ok) throw new Error(`Update failed (${res.status})`);
      const data = await res.json();
      if (data.hostname) setInstanceHost(data.hostname);
      if (data.task) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      const data = await res.json();
      if (data.hostname) setInstanceHost(data.hostname);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main style={{ maxWidth: 640, margin: '40px auto', fontFamily: 'system-ui, sans-serif', padding: '0 16px' }}>
      <h1>TaskHub</h1>
      <p>
        API Health: <strong>{healthStatus}</strong> | Served by instance: <strong>{instanceHost}</strong>
      </p>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task title..."
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit" style={{ padding: '8px 16px' }}>Add</button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {loading ? (
        <p>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p>No tasks yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {tasks.map((task) => (
            <li
              key={task.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 0',
                borderBottom: '1px solid #ddd',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={Boolean(task.done)} onChange={() => handleToggle(task)} />
                <span style={{ textDecoration: task.done ? 'line-through' : 'none' }}>{task.title}</span>
              </label>
              <button type="button" onClick={() => handleDelete(task.id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
