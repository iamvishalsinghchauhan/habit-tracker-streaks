# Habit Tracker with Timezone-Aware Streaks

A full-stack take-home assignment implementation for a Habit Tracker where streaks are based on the user's **local calendar day**, not elapsed hours.

## Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- ORM: Prisma
- Auth: JWT + bcrypt
- Validation: Zod
- Timezone handling: Luxon
- Tests: Vitest

## Core design: local day is explicit

A check-in stores two different concepts:

```text
completedAt = exact instant in UTC
localDate   = YYYY-MM-DD in the user's IANA timezone
```

For example, for `Asia/Kolkata`:

```text
2026-03-11T21:30:00Z
        ↓ converted to Asia/Kolkata
2026-03-12 03:00
        ↓
localDate = 2026-03-12
```

Streak calculation and duplicate prevention use `localDate`, not timestamp differences.

## Database enforcement

The Prisma schema contains:

```text
@@unique([habitId, localDate])
```

Therefore, only one check-in can exist for a habit on a particular local day. The application also checks before inserting to return a clear `409` error, while the database remains the final protection against race conditions.

## Where timezone logic lives

All local-day logic is isolated in:

```text
server/src/utils/timezone.ts
```

This file owns:

- IANA timezone validation
- Parsing `YYYY-MM-DD`
- Getting today's local date
- Future-date validation
- Habit creation-date validation
- Local-date arithmetic
- Current streak calculation
- Longest streak calculation

Controllers do not contain ad-hoc timezone calculations.

## Current streak logic

1. Get today's date in the user's timezone.
2. If today is checked in, start from today.
3. Otherwise, if yesterday is checked in, start from yesterday.
4. Otherwise the current streak is `0`.
5. Move backward one **local calendar day** at a time until a day is missing.

This matches the assignment rule that the frontend never decides whether a streak is alive.

## Longest streak logic

The server sorts unique `localDate` values and walks through them. If the next value is exactly one local calendar day after the previous value, the running streak increases. Otherwise it resets to `1`.

Backfilling automatically changes streaks because every habit read recalculates streaks from the complete set of stored local dates.

## Backfilled timestamps

A backfilled check-in represents a date, not a user-entered time of day. The implementation stores **local noon converted to UTC** as `completedAt`, while `localDate` remains the authoritative value for business logic. Using noon avoids most DST transition boundaries.

## Setup

### 1. Clone and install

```bash
git clone <your-repository-url>
cd habit-tracker
npm install
npm run install:all
```

### 2. Start PostgreSQL

With Docker:

```bash
docker compose up -d
```

### 3. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `JWT_SECRET` with a long random value.

### 4. Create database tables

```bash
cd server
npx prisma generate
npx prisma migrate dev --name init
cd ..
```

### 5. Run

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- Health check: http://localhost:4000/health

## API

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Habits

- `GET /api/habits`
- `POST /api/habits`
- `GET /api/habits/:id`
- `PUT /api/habits/:id`
- `DELETE /api/habits/:id`

### Check-ins

- `POST /api/habits/:id/checkins`
- `GET /api/habits/:id/checkins`

A check-in body can be empty for today:

```json
{}
```

Or provide a past local date:

```json
{ "localDate": "2026-08-20" }
```

The server rejects:

- future local dates
- dates before the habit's local creation date
- duplicate local days
- habits belonging to other users

## Tests

Run:

```bash
npm test
```

The tests cover:

- local calendar-day streaks
- current streak ending today
- current streak ending yesterday
- broken streaks
- longest streaks
- duplicate local-date handling
- month boundaries

## Suggested Git workflow

```bash
git init
git add .
git commit -m "Initial habit tracker implementation"

git checkout -b feature/habit-tracker
# make any final changes

git add .
git commit -m "Add timezone aware check-ins and streaks"
git push origin feature/habit-tracker
```

Then open a Pull Request from `feature/habit-tracker` into `main`.

## 5–10 minute walkthrough outline

1. Show registration and timezone selection.
2. Create a habit.
3. Check in for today.
4. Show current and longest streaks.
5. Backfill a previous date.
6. Demonstrate duplicate rejection.
7. Demonstrate future-date rejection.
8. Explain `completedAt` versus `localDate`.
9. Open `server/src/utils/timezone.ts`.
10. Explain the database unique constraint and why the server calculates streaks.

## Production-minded decisions

- Passwords are hashed with bcrypt.
- JWT protects habit and check-in routes.
- Ownership is enforced in database queries.
- Zod validates request input.
- Database unique constraint prevents race-condition duplicates.
- Timezone logic is isolated and testable.
- Streaks are server-side only.
- Environment variables are used for secrets and URLs.
