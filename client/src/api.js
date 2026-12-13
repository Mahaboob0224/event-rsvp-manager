async function request(path, method = 'GET', body) {
  let res;
  try {
    res = await fetch(`/api/events${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Cannot reach the server');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.message || 'Cannot reach the server');
  return data;
}

export const getEvents = () => request('');
export const createEvent = event => request('', 'POST', event);
export const updateEvent = (id, event) => request(`/${id}`, 'PUT', event);
export const deleteEvent = id => request(`/${id}`, 'DELETE');
export const addRsvp = (id, attendee) => request(`/${id}/rsvp`, 'POST', attendee);
export const cancelRsvp = (id, attendeeId) => request(`/${id}/rsvp/${attendeeId}`, 'DELETE');
