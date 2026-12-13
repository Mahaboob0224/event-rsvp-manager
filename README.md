# Event RSVP Manager

A MERN app for creating events and collecting sign-ups, without duplicate registrations or overbooking.

## Features
- Create, edit, delete and search events
- RSVP with name and email, and cancel a registration
- Capacity limit, enforced even for simultaneous requests
- Duplicate emails blocked (ignoring case)
- No RSVP after an event has started
- Validation and error messages on frontend and backend

## Technologies
MongoDB, Mongoose, Express.js, React, Node.js, Vite

## Architecture
    React (client) -> /api/events -> Express routes -> Mongoose model -> MongoDB

- `server/models` - data model (attendees are stored inside each event)
- `server/routes` - API endpoints
- `server/app.js` - app setup and central error handling
- `client/src/api.js` - all API calls
- `client/src/components` - event form and event card

## API
| Method | URL | Purpose |
|---|---|---|
| GET | /api/events | List events |
| GET | /api/events/:id | Get one event |
| POST | /api/events | Create |
| PUT | /api/events/:id | Edit |
| DELETE | /api/events/:id | Delete |
| POST | /api/events/:id/rsvp | Register `{name, email}` |
| DELETE | /api/events/:id/rsvp/:attendeeId | Cancel a registration |

## Setup and run
Needs Node.js 22 or later, and MongoDB (a free Atlas cluster or a local install).

**Terminal 1 - backend**

    cd server
    npm install
    copy .env.example .env      (macOS/Linux: cp .env.example .env)

Put your connection string in `.env` as `MONGO_URI`, then:

    npm start

**Terminal 2 - frontend**

    cd client
    npm install
    npm run dev

Open http://localhost:5173

## Tests
    cd server
    npm test

The first run downloads a temporary MongoDB, so it needs internet and takes longer. It does not touch your own database.

## Known limitations
- No login: anyone can edit or delete events and cancel registrations
- Emails are partly hidden in responses, but this is not access control
- No email confirmation or waiting list
- The API accepts past dates (the create form does not)
- No pagination

## Screenshots
<!-- Add screenshots of your running app here -->

## AI development experience
<!-- Fill in only with what you really did. Also mention other AI help you used. -->

| # | Task | What I asked Code0 | What I verified | Outcome |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
