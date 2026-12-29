# MentorWindow

**SDG target 4.4 — Skills for work.** Technical and vocational learners struggle to book short, practical peer-tutoring sessions because scheduling happens across scattered chats with no clear availability.

MentorWindow gives tutors a profile and open session slots. Learners browse filtered slots, book a session, and can cancel or delete their own booking. Tutors can review bookings for their profiles and mark sessions completed or canceled.

Every account, name, email address, profile, slot, note, and booking created by the seed script or shown in these instructions is synthetic and invented. Do not put real personal data in this local demo.

## Requirements

- Node.js 20 or newer and npm
- MongoDB 7 or newer, running locally on port `27017` (or update `MONGODB_URI`)

If you use Docker and do not already have a local MongoDB, start one with:

```sh
docker run --rm -d --name mentorwindow-mongo -p 27017:27017 mongo:7
```

## API setup

In a terminal at the repository root:

```sh
cd apps/api
npm ci
cp ../../.env.example .env
```

Open `apps/api/.env` and replace `JWT_SECRET` with a random local value. You can generate one with `openssl rand -hex 32`. Keep `.env` local; it is ignored by Git. The example uses the local MongoDB database `mentorwindow`.

Seed the local database with the invented tutor, learner, tutor profile, and two open slots:

```sh
npm run seed
```

Seed demo logins:

| Role | Email | Password |
| --- | --- | --- |
| Tutor | `tutor.seed@mentorwindow.test` | `MentorWindowSeedTutor2027!` |
| Learner | `learner.seed@mentorwindow.test` | `MentorWindowSeedLearner2027!` |

Run the API unit tests:

```sh
npm test
```

The end-to-end test uses a separate database. It rejects a database name that doesn’t contain `_test` or `_e2e`, then creates a process-specific database and drops it when the test finishes:

```sh
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/mentorwindow_test npm run test:e2e
```

Start the API:

```sh
npm run start:dev
```

The API listens at `http://localhost:3000`. Swagger is at `http://localhost:3000/api/docs`.

## Web setup

Open a second terminal at the repository root:

```sh
cd apps/web
npm ci
cp ../../.env.example .env.local
npm run build
npm run dev
```

`VITE_API_URL` in `.env.local` should be `http://localhost:3000`. Open the Vite URL printed by the dev server, usually `http://localhost:5173`.

## Local browser API note

The web app and API use different local ports. The current API bootstrap doesn’t enable CORS, so browsers may block web app requests even when both servers are running. Swagger requests at `http://localhost:3000/api/docs` and the web production build work independently. Browser-based login and data screens need a local same-origin proxy or API CORS support; this repository setup does not configure either.
