# ChoreShare (Team Oriole)

ChoreShare is a web app for households that share chores. Members post chores worth points, claim and complete them to earn points, and spend those points on rewards. A leaderboard shows who earned the most this week and this month.

Built for CS 320 by Team Oriole.

## Features

- **Google sign-in.** Your account is created the first time you sign in.
- **Households.** Create one and share its 6-character invite code, or join one with a code. The owner can remove members, and any other member can leave.
- **Chores.** Each chore goes from *Available* to *In progress* (claimed) to *Completed*. Completing one earns its points, up to 100 per chore. Only the person who created a chore can remove it.
- **Rewards.** Personal or group rewards cost points. Redeemed rewards appear in Reward History.
- **Calendar and leaderboard.** See chores by due date and rank members by points earned this week or this month.

## Tech stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Python, FastAPI
- **Database and auth:** Supabase (Postgres and Google sign-in)

## Project structure

```
backend/    FastAPI app (main.py, routers for auth, groups, chores, rewards) and pytest tests
frontend/   Next.js app (src/app for pages, src/lib for API calls) and Vitest tests
prototype/  Early HTML prototype
```

## Running locally

You need **Python 3.10+**, **Node.js 20.9+**, and a free **[Supabase](https://supabase.com)** project.

### 1. Set up Supabase

1. In the Supabase **SQL Editor**, run the SQL in [Database setup](#database-setup).
2. Turn on Google sign-in:
   - In Google Cloud Console, create an OAuth client ID (Web application). Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
   - In Supabase, go to **Authentication → Sign In / Providers → Google**, turn it on, and paste in the client ID and secret.
3. In Supabase **Authentication → URL Configuration**, set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to **Redirect URLs**.
4. From **Project Settings → API**, copy the project URL, the **anon** key, and the **service_role** key.

### 2. Start the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<service_role key>
```

Start the server:

```bash
uvicorn main:app --reload --env-file .env
```

The API runs at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=<anon key>
```

Start the app:

```bash
npm run dev
```

Open **http://localhost:3000**, sign in with Google, and create or join a household.

> Keep the service_role key only in `backend/.env`. Never put it in the frontend or commit it to git.

## Database setup

Run this once in the Supabase SQL Editor:

```sql
create table if not exists users (
  id          bigint generated always as identity primary key,
  auth_id     uuid unique,
  name        text,
  email       text unique,
  created_at  timestamptz not null default now()
);

create table if not exists groups (
  id                bigint generated always as identity primary key,
  name              text not null,
  owner_id          bigint not null references users(id),
  max_chore_points  integer default 100,
  invite_code       text unique not null,
  created_at        timestamptz not null default now()
);

create table if not exists group_members (
  id            bigint generated always as identity primary key,
  group_id      bigint not null references groups(id) on delete cascade,
  user_id       bigint not null references users(id) on delete cascade,
  role          text not null default 'member' check (role in ('owner', 'member')),
  points        integer not null default 0,
  week_points   integer not null default 0,
  month_points  integer not null default 0,
  joined_at     timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists chores (
  id            bigint generated always as identity primary key,
  group_id      bigint not null references groups(id) on delete cascade,
  created_by    bigint not null references users(id),
  assignee_id   bigint references users(id),
  title         text not null,
  description   text not null default '',
  points        integer not null check (points >= 1),
  status        text not null default 'available'
                check (status in ('available', 'in_progress', 'completed')),
  due           date,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create table if not exists rewards (
  id           bigint generated always as identity primary key,
  group_id     bigint not null references groups(id) on delete cascade,
  created_by   bigint not null references users(id),
  name         text not null,
  cost         integer not null check (cost >= 1),
  type         text not null check (type in ('individual', 'group')),
  redeemed_by  bigint references users(id),
  redeemed_at  timestamptz
);
```

## Running tests

The backend tests use an in-memory database, so they don't need Supabase.

From the repo root:

```bash
# Backend (with the virtual environment active)
cd backend
pytest

# Frontend
cd ../frontend
npx vitest run
```

## Team

- **Frontend:** Shambhavi Upadhyay, Jennifer Ye, Will Hammond
- **Backend and database:** Aviral Poddar, Nathan Cardin, Tanish Gupta, Nathan Lam
