import { useCallback, useEffect, useState } from 'react';
import * as api from './api.js';
import EventForm from './components/EventForm.jsx';
import EventCard from './components/EventCard.jsx';

export default function App() {
  const [events, setEvents] = useState([]);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setEvents(await api.getEvents());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(data) {
    if (editing) await api.updateEvent(editing._id, data);
    else await api.createEvent(data);
    setEditing(null);
    await load();
  }

  async function remove(event) {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    try {
      await api.deleteEvent(event._id);
      if (editing?._id === event._id) setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const term = search.trim().toLowerCase();
  const visible = events.filter(e =>
    `${e.title} ${e.location}`.toLowerCase().includes(term) &&
    (!openOnly || (e.seatsLeft > 0 && new Date(e.date) > new Date()))
  );

  return (
    <main>
      <header className="hero">
        <h1>Event RSVP Manager</h1>
        <p>Create events, collect sign-ups and never overbook.</p>
        <div className="stats">
          <div><strong>{events.length}</strong><span>Events</span></div>
          <div><strong>{events.filter(e => new Date(e.date) > new Date()).length}</strong><span>Upcoming</span></div>
          <div><strong>{events.reduce((sum, e) => sum + e.attendees.length, 0)}</strong><span>Sign-ups</span></div>
        </div>
      </header>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="layout">
      <aside>
      <EventForm key={editing?._id ?? 'new'} event={editing} onSave={save} onCancel={() => setEditing(null)} />
      </aside>

      <section>
      <div className="filters">
        <input aria-label="Search" placeholder="Search title or location" value={search}
          onChange={e => setSearch(e.target.value)} />
        <label className="inline">
          <input type="checkbox" checked={openOnly} onChange={e => setOpenOnly(e.target.checked)} />
          Open for sign-up only
        </label>
      </div>

      {loading && <p>Loading…</p>}
      {!loading && visible.length === 0 && <p className="empty">No events to show.</p>}
      <div className="grid">
      {visible.map(event => (
        <EventCard key={event._id} event={event} onChanged={load}
          onEdit={() => { setEditing(event); window.scrollTo(0, 0); }}
          onDelete={() => remove(event)} />
      ))}
      </div>
      </section>
      </div>
    </main>
  );
}
