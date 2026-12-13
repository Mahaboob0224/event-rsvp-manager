const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const Event = require('../models/Event');

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(() => mongoose.connection.db.dropDatabase());

const sample = (extra = {}) => ({
  title: 'Java Workshop',
  location: 'Lab 2',
  date: new Date(Date.now() + 86400000).toISOString(),
  capacity: 2,
  ...extra
});
const createEvent = async extra => (await request(app).post('/api/events').send(sample(extra))).body;
const rsvp = (id, email) => request(app).post(`/api/events/${id}/rsvp`).send({ name: 'Test', email });

test('creates and lists an event', async () => {
  await request(app).post('/api/events').send(sample()).expect(201);
  const res = await request(app).get('/api/events').expect(200);
  assert.strictEqual(res.body.length, 1);
  assert.strictEqual(res.body[0].seatsLeft, 2);
});

test('rejects past dates without saving the event', async () => {
  const date = new Date(Date.now() - 60000).toISOString();
  await request(app).post('/api/events').send(sample({ date }))
    .expect(400, { message: 'Choose a future date and time' });
  await request(app).get('/api/events').expect(200, []);
});

test('rejects invalid input', async () => {
  await request(app).post('/api/events').send({}).expect(400);
  await request(app).post('/api/events').send(sample({ capacity: 0 })).expect(400);
  await request(app).get('/api/events/abc').expect(400);
  const event = await createEvent();
  await rsvp(event._id, 'not-an-email').expect(400);
});

test('blocks duplicate email, ignoring case', async () => {
  const event = await createEvent();
  await rsvp(event._id, 'a@example.com').expect(201);
  await rsvp(event._id, 'A@Example.com').expect(409);
});

test('never exceeds capacity with simultaneous requests', async () => {
  const event = await createEvent();
  const results = await Promise.all([1, 2, 3, 4, 5].map(i => rsvp(event._id, `u${i}@example.com`)));
  assert.strictEqual(results.filter(r => r.status === 201).length, 2);
  assert.strictEqual(results.filter(r => r.status === 409).length, 3);
});

test('cancelling a nonexistent registration returns 404', async () => {
  const event = await createEvent();
  const missingId = new mongoose.Types.ObjectId();
  await request(app).delete(`/api/events/${event._id}/rsvp/${missingId}`)
    .expect(404, { message: 'Registration not found' });
});

test('cancelling frees a seat', async () => {
  const event = await createEvent({ capacity: 1 });
  const first = await rsvp(event._id, 'a@example.com');
  await request(app).delete(`/api/events/${event._id}/rsvp/${first.body.attendees[0]._id}`).expect(200);
  await rsvp(event._id, 'b@example.com').expect(201);
});

test('edit cannot drop capacity below registrations', async () => {
  const event = await createEvent();
  await rsvp(event._id, 'a@example.com');
  await rsvp(event._id, 'b@example.com');
  await request(app).put(`/api/events/${event._id}`).send({ capacity: 1 }).expect(409);
  await request(app).put(`/api/events/${event._id}`).send({ capacity: 5 }).expect(200);
});

test('blocks RSVP for a past event, and deletes it', async () => {
  const event = await createEvent();
  await Event.findByIdAndUpdate(event._id, { date: new Date(Date.now() - 60000) });
  await rsvp(event._id, 'a@example.com').expect(409);
  await request(app).delete(`/api/events/${event._id}`).expect(204);
  await request(app).get(`/api/events/${event._id}`).expect(404);
});
