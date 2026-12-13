const router = require('express').Router();
const Event = require('../models/Event');
const { HttpError, toResponse } = require('../utils');

// Only these fields may be set by the client (attendees are excluded on purpose)
const FIELDS = ['title', 'description', 'location', 'date', 'capacity'];
const pickFields = (body = {}) =>
  Object.fromEntries(FIELDS.filter(f => body[f] !== undefined).map(f => [f, body[f]]));

async function findEvent(id) {
  const event = await Event.findById(id);
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}

router.get('/', async (req, res) => {
  const events = await Event.find().sort('date');
  res.json(events.map(toResponse));
});

router.get('/:id', async (req, res) => {
  res.json(toResponse(await findEvent(req.params.id)));
});

router.post('/', async (req, res) => {
  const event = new Event(pickFields(req.body));
  if (event.date && event.date <= new Date()) throw new HttpError(400, 'Choose a future date and time');
  await event.save();
  res.status(201).json(toResponse(event));
});

router.put('/:id', async (req, res) => {
  const event = await findEvent(req.params.id);
  event.set(pickFields(req.body));
  await event.validate();

  // Atomic check: capacity can never drop below the number already registered
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, $expr: { $lte: [{ $size: '$attendees' }, event.capacity] } },
    pickFields(req.body),
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) throw new HttpError(409, 'Capacity cannot be less than the people already registered');
  res.json(toResponse(updated));
});

router.delete('/:id', async (req, res) => {
  await (await findEvent(req.params.id)).deleteOne();
  res.status(204).end();
});

router.post('/:id/rsvp', async (req, res) => {
  const event = await findEvent(req.params.id);
  const { name, email } = req.body ?? {};

  // Validate the attendee using the schema (this also lowercases the email)
  const attendee = event.attendees.create({ name, email });
  await attendee.validate();

  // One atomic update, so two people cannot both take the last seat
  const updated = await Event.findOneAndUpdate(
    {
      _id: event._id,
      date: { $gt: new Date() },
      'attendees.email': { $ne: attendee.email },
      $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] }
    },
    { $push: { attendees: attendee } },
    { returnDocument: 'after' }
  );
  if (updated) return res.status(201).json(toResponse(updated));

  // The update did not match: find out why
  const current = await findEvent(req.params.id);
  if (current.date <= new Date()) throw new HttpError(409, 'This event has already started');
  if (current.attendees.some(a => a.email === attendee.email)) {
    throw new HttpError(409, 'This email is already registered');
  }
  throw new HttpError(409, 'Event is full');
});

router.delete('/:id/rsvp/:attendeeId', async (req, res) => {
  const event = await findEvent(req.params.id);
  if (!event.attendees.id(req.params.attendeeId)) throw new HttpError(404, 'Registration not found');
  const updated = await Event.findByIdAndUpdate(
    event._id,
    { $pull: { attendees: { _id: req.params.attendeeId } } },
    { returnDocument: 'after' }
  );
  res.json(toResponse(updated));
});

module.exports = router;
