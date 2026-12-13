import { useState } from 'react';
import * as api from '../api.js';

export default function EventCard({ event, onChanged, onEdit, onDelete }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState({ text: '', isError: false });
  const [busy, setBusy] = useState(false);

  const past = new Date(event.date) <= new Date();
  const full = event.seatsLeft === 0;

  const taken = Math.min(100, (event.attendees.length / event.capacity) * 100);
  const [badge, tone] = past ? ['Started', 'muted'] : full ? ['Full', 'red']
    : event.seatsLeft <= event.capacity * 0.2 ? ['Filling fast', 'amber'] : ['Open', 'green'];
  const date = new Date(event.date);

  async function run(action, success) {
    setBusy(true);
    try {
      await action();
      setMessage({ text: success, isError: false });
      return true;
    } catch (err) {
      setMessage({ text: err.message, isError: true });
      return false;
    } finally {
      await onChanged();
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (await run(() => api.addRsvp(event._id, { name, email }), 'You are registered!')) {
      setName('');
      setEmail('');
    }
  }

  return (
    <article className="card">
      <div className="card-head">
        <div className="date">
          <strong>{date.getDate()}</strong>
          <span>{date.toLocaleString(undefined, { month: 'short' })}</span>
        </div>
        <div className="title">
          <h2>{event.title}</h2>
          <p>{date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · {event.location}</p>
        </div>
        <span className={`badge ${tone}`}>{badge}</span>
      </div>
      {event.description && <p>{event.description}</p>}
      <div className="bar"><div className={tone} style={{ width: `${taken}%` }} /></div>
      <p className="seats">{past ? 'Event has started' : full ? 'Event full' : `${event.seatsLeft} of ${event.capacity} seats left`}</p>

      {!past && !full && (
        <form className="rsvp" onSubmit={submit}>
          <input aria-label="Your name" placeholder="Your name" value={name} maxLength={60}
            onChange={e => setName(e.target.value)} required />
          <input aria-label="Your email" placeholder="Your email" type="email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <button disabled={busy}>RSVP</button>
        </form>
      )}
      {message.text && <p className={message.isError ? 'error' : 'success'} role="status">{message.text}</p>}

      <details>
        <summary>Attendees ({event.attendees.length})</summary>
        <ul>
          {event.attendees.map(a => (
            <li key={a._id}>
              {a.name} ({a.email})
              <button className="link" disabled={busy}
                onClick={() => window.confirm(`Cancel ${a.name}'s registration?`) &&
                  run(() => api.cancelRsvp(event._id, a._id), 'Registration cancelled')}>
                Cancel
              </button>
            </li>
          ))}
        </ul>
      </details>

      <button className="secondary" onClick={onEdit}>Edit</button>
      <button className="danger" onClick={onDelete}>Delete</button>
    </article>
  );
}
