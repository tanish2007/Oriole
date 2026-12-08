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

### 1. Install what you need

- **Python 3.10 or newer** (check with `python --version`)
- **Node.js 20.9 or newer** (check with `node --version`)
- **Git Bash.** It comes with [Git for Windows](https://git-scm.com). On Mac and Linux, the normal terminal works.

### 2. Get the Supabase URL and keys

The app stores data in Supabase and uses it for Google sign-in. You need three values: the **project URL**, a **publishable key** and a **secret key**.

- **Using the team's project:** ask a teammate for the three values, then go to step 3. You can skip the Google and Supabase setup below.
- **Using your own project:** do [Set up your own Supabase project](given below on how to do it)(#set-up-your-own-supabase-project) first, then come back here.

### 3. Create the two env files

From the repo root, copy the examples:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Open each new file and replace the placeholders. Keep the variable names exactly as written.

**`backend/.env`**

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<your secret key>
```

**`frontend/.env.local`**

```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=<your publishable key>
```

- Both files use the **same project URL**.
- The backend gets the **secret** key. The frontend gets the **publishable** key. Do not mix them up. The frontend runs in the browser, so anything in it is public.
- Never commit these files. Both are already in `.gitignore`.

### 4. Start the app

`start.sh` is a Bash script, so it **must run in Git Bash**. It does not work in PowerShell or Command Prompt.

1. In VS Code, open the terminal panel. Click the **down arrow next to the +** and choose **Git Bash**. The prompt should no longer start with `PS`.
2. Go to the repo folder (skip this if the terminal is already there). Use your own path:

   ```bash
   cd "/c/Users/<you>/path/to/Oriole"
   ```

3. Run:

   ```bash
   ./start.sh
   ```

The first run installs the dependencies, which takes a few minutes. After that it starts right away.

### 5. Use the app

Open **http://localhost:3000** and click **Sign in with Google**. The API runs at `http://localhost:8000`, and its docs are at `http://localhost:8000/docs`. Press **Ctrl+C** in the terminal to stop both servers.

If you change an env file, stop the app and run `./start.sh` again. Next.js only reads `.env.local` at startup.

### Common problems

| What you see | Fix |
|---|---|
| Nothing happens when you run `./start.sh` | You are in PowerShell. Switch the terminal to Git Bash. |
| "Sign-in is not set up" on the login page | The frontend env file is missing a value or a variable name is wrong. Check it against the example, then restart. |
| "Failed to fetch" on a page | The backend crashed or has a wrong key. Look at the backend output in the terminal. |
| "Invalid API key" | The wrong key is in the wrong file, or the key was copied incompletely. |
| Google says "redirect_uri_mismatch" | The redirect URI in Google Cloud does not match `https://<project-ref>.supabase.co/auth/v1/callback` exactly. |

## Set up your own Supabase project

Skip this if you're using the team's project. It has three parts: Supabase, Google, then the keys.

### A. Create the Supabase project and tables

1. Go to [supabase.com](https://supabase.com), sign in and click **New project**. Pick a name and a database password, then wait for it to finish.
2. Open **SQL Editor**, paste in the SQL at the bottom of this section and click **Run without rls**.

3. Note your **project ref**. It is the first part of your project URL: `https://<project-ref>.supabase.co`.

### B. Create the Google OAuth client

Google sign-in needs an OAuth client ID. This is done in [Google Cloud Console](https://console.cloud.google.com).

1. **Create a project.** Click the project name at the top of the page, then **New Project**. Name it `ChoreShare` and click **Create**. Make sure it is selected in the same dropdown.
2. **Set up the consent screen.** Open the menu (☰), then **APIs & Services**, then **OAuth consent screen** (it may be called **Google Auth Platform**). Click **Get started** and fill in:
   - **App name:** ChoreShare
   - **User support email:** your email
   - **Audience:** **External**, so anyone with a Google account can sign in
   - **Contact email:** your email

   Accept the terms and click **Create**.
3. **Create the client ID.** Go to **Clients** (or **Credentials**), click **Create client** (or **Create credentials**, then **OAuth client ID**), and fill in:
   - **Application type:** Web application
   - **Name:** ChoreShare Web
   - **Authorized redirect URIs:** click **Add URI** and paste `https://<project-ref>.supabase.co/auth/v1/callback`. Use your own project ref.
   - Leave **Authorized JavaScript origins** empty.
4. Click **Create**. A box shows your **Client ID** and **Client secret**. Copy both and keep them somewhere safe.

### C. Turn on Google in Supabase

1. In Supabase, go to **Authentication**, then **Sign In / Providers**, then **Google**.
2. Turn **Enable Sign in with Google** on.
3. Paste the **Client ID** and **Client secret** from Google. Click **Save**.
4. Go to **Authentication**, then **URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** click **Add URL**, enter `http://localhost:3000/auth/callback` and save.

### D. Copy the keys

1. In Supabase, go to **Project Settings**, then **API Keys** (older projects: **API**).
2. Copy the **Project URL**. It goes in both env files.
3. Copy the **Publishable key** (older projects call it the **anon** key). It goes in `frontend/.env.local` as `NEXT_PUBLIC_SUPABASE_KEY`.
4. Copy the **Secret key** (older projects call it the **service_role** key). It goes in `backend/.env` as `SUPABASE_KEY`. Click **Reveal** to see it. Never share it or commit it.

Then go back to [step 3 of Running locally](#3-create-the-two-env-files).

### SQL for the tables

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
  invite_code       text unique not null
);

create table if not exists group_members (
  group_id      bigint not null references groups(id) on delete cascade,
  user_id       bigint not null references users(id) on delete cascade,
  role          text not null default 'member' check (role in ('owner', 'member')),
  points        integer not null default 0,
  week_points   integer not null default 0,
  month_points  integer not null default 0,
  primary key (group_id, user_id)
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
