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

You need **Python 3.10+** and **Node.js 20.9+**. On Windows, use Git Bash or WSL.

1. Copy the two example env files:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   ```

2. Fill in the Supabase URL and keys. Ask a teammate for the team project's keys, or [use your own Supabase project](#using-your-own-supabase-project).

3. Start the app:

   ```bash
   ./start.sh
   ```

   The first run installs dependencies, which takes a few minutes. After that it starts right away.

Open **http://localhost:3000** and sign in with Google. The API runs at `http://localhost:8000` (docs at `/docs`). Press **Ctrl+C** to stop both servers.

> `SUPABASE_KEY` in `backend/.env` is the secret service_role key. Never put it in the frontend or commit it to git. Both env files are already in `.gitignore`.

## Using your own Supabase project

Skip this if you're using the team's project.

1. Create a project at [supabase.com](https://supabase.com) and run the SQL below in its **SQL Editor**.
2. Turn on Google sign-in:
   - In Google Cloud Console, create an OAuth client ID (Web application). Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
   - In Supabase, go to **Authentication → Sign In / Providers → Google**, turn it on, and paste in the client ID and secret.
3. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to **Redirect URLs**.
4. From **Project Settings → API**, copy the project URL, the **anon** key (for `frontend/.env.local`), and the **service_role** key (for `backend/.env`).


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

Run `./start.sh` once first so dependencies are installed, then from the repo root:

```bash
(cd backend && .venv/bin/pytest)
(cd frontend && npx vitest run)
```

## Team

- **Frontend:** Shambhavi Upadhyay, Jennifer Ye, Will Hammond
- **Backend and database:** Aviral Poddar, Nathan Cardin, Tanish Gupta, Nathan Lam
