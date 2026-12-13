# ChoreShare

ChoreShare is a web app for households that share chores. Members post chores worth points, claim and complete them to earn points, and spend those points on rewards. A leaderboard ranks who earned the most this week and this month.

**Who this is for:** course staff and classmates assessing the project by installing and using it on their own machine.

**What you need before you start**

- About **20-40 minutes** the first time (Supabase + Google take most of that)
- A free [Supabase](https://supabase.com) account and a free [Google Cloud](https://console.cloud.google.com) project
- Your own Google account to sign in

There is no guest mode. The UI only works after **Sign in with Google**, which requires your own Supabase project and Google OAuth client.

**Stack:** Next.js frontend, FastAPI backend, Supabase (Postgres + Google auth).

## Quick path

1. Install Python 3.10+, Node.js 20.9+, and Git (see [Prerequisites](#prerequisites)).
2. Clone the repo and `cd Oriole`.
3. Create a Supabase project, run the [SQL](#a-create-the-project-and-tables), set up Google OAuth, enable Google in Supabase.
4. Copy the example env files and paste your real keys.
5. Run `chmod +x start.sh` once, then `./start.sh`.
6. Open [http://localhost:3000](http://localhost:3000), sign in, create a group, add a chore.
7. (Optional) Run the tests.

---

## Prerequisites

You need a terminal, Python, and Node.js. If you already have them, skip ahead after the version checks.

### Terminal

- **macOS:** open **Terminal** (Spotlight → “Terminal”).
- **Linux:** open your usual terminal app.
- **Windows:** install [Git for Windows](https://git-scm.com/downloads), then open **Git Bash** (not PowerShell or Command Prompt). `./start.sh` needs Bash.

### Python 3.10 or newer

1. Check what you have:

   ```bash
   python3 --version
   ```

   You want something like `Python 3.10.x` or higher. If the command is not found, or the version is below 3.10, install Python.

2. Install if needed:
   - **macOS / Windows:** download the latest installer from [python.org/downloads](https://www.python.org/downloads/). On Windows, check **Add python.exe to PATH** during setup, then open a **new** terminal.
   - **Linux (Debian/Ubuntu):**  
     `sudo apt update && sudo apt install -y python3 python3-venv python3-pip`
   - **Linux (Fedora):**  
     `sudo dnf install -y python3 python3-pip`

3. Confirm again with `python3 --version`.

### Node.js 20.9 or newer

npm ships with Node; you do not install it separately.

1. Check what you have:

   ```bash
   node --version
   npm --version
   ```

   You want Node `v20.9.0` or higher (for example `v20.19.0` or `v22.x`).

2. Install if needed: follow the **LTS** download for your OS at [nodejs.org](https://nodejs.org/) (Node 20.x or any newer LTS is fine). Run the installer (or follow the Linux install steps on that page), then open a **new** terminal.

3. Confirm again with `node --version` and `npm --version`.

### Git

If `git --version` fails:

- **macOS:** `xcode-select --install`, or install from [git-scm.com](https://git-scm.com/downloads)
- **Windows:** included with [Git for Windows](https://git-scm.com/downloads) (same install as Git Bash)
- **Linux (Debian/Ubuntu):** `sudo apt install -y git`

---

## 1. Get the code

```bash
git clone https://github.com/tanish2007/Oriole.git
cd Oriole
```

Or download the ZIP from [github.com/tanish2007/Oriole](https://github.com/tanish2007/Oriole), unzip it, and `cd` into the folder.

You should be in the repo root — the folder that contains `backend/`, `frontend/`, and `start.sh`. Check with:

```bash
ls
```

---

## 2. Set up Supabase and Google sign-in

### A. Create the project and tables

1. Go to [supabase.com](https://supabase.com), sign in, and create a **New project**. Choose a name and database password, then wait until it is ready.
2. Open **SQL Editor**, paste **all** of the SQL below, and click **Run**. You should see success (no errors).
3. Note your **project ref** — the subdomain in `https://<project-ref>.supabase.co`.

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

### B. Create a Google OAuth client

1. Open [Google Cloud Console](https://console.cloud.google.com). Create a project (or select one) and name it something like `ChoreShare`.
2. Open **APIs & Services** → **OAuth consent screen** (sometimes under **Google Auth Platform**). Configure:
   - **App name:** ChoreShare
   - **User support email** and **Contact email:** your email
   - **Audience:** **External**
3. If the app stays in **Testing** mode (the default), open **Audience** (or **Test users**) and **add the Google account(s)** you will use to sign in. Otherwise Google shows an “access blocked” / “app has not completed verification” screen.
4. Go to **Clients** (or **Credentials**) → **Create client** / **OAuth client ID**:
   - **Application type:** Web application
   - **Name:** ChoreShare Web
   - **Authorized redirect URIs:** add exactly  
     `https://<project-ref>.supabase.co/auth/v1/callback`  
     (use your project ref; leave Authorized JavaScript origins empty)
5. Create the client and copy the **Client ID** and **Client secret**.

### C. Enable Google in Supabase

1. In Supabase: **Authentication** → **Sign In / Providers** → **Google**. Enable it and paste the Client ID and Client secret. Save.
2. **Authentication** → **URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`

### D. Copy the API keys

1. Supabase → **Project Settings** → **API Keys** (older UI: **API**).
2. Copy the **Project URL** (used in both env files).
3. Copy the **Publishable** key (older name: **anon**) — for the frontend.
4. Copy the **Secret** key (older name: **service_role**) — for the backend. Click **Reveal** to see it. Do not commit or share it.

---

## 3. Create the env files

From the repo root, copy the examples:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

On Windows, if you are not in Git Bash, you can instead copy each `.env.example` file in File Explorer and rename the copies to `.env` (backend) and `.env.local` (frontend).

Open both new files in any text editor (VS Code, TextEdit, Notepad, nano, etc.). Replace every placeholder with your real values, then **save**.

**`backend/.env`** (example shape — use your own URL and secret key):

```
SUPABASE_URL=https://abcdefghijklmnop.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-secret-key-here
```

**`frontend/.env.local`:**

```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-publishable-key-here
```

Rules that matter:

- Both files use the **same** project URL.
- Backend gets the **secret** key; frontend gets the **publishable** key. Do not mix them up.
- Leaving text like `<project-ref>` or `<your secret key>` will break the app.
- Do not commit these files (they are ignored under `backend/` and `frontend/`).

---

## 4. Run the app

### Option A — one command (recommended)

From the repo root, make the script executable once, then start:

```bash
chmod +x start.sh
./start.sh
```

The first run creates a Python virtualenv, installs backend and frontend dependencies (a few minutes), then starts both servers. Later runs start much faster. Press **Ctrl+C** in that terminal to stop everything.

On Windows, run this from **Git Bash**, not PowerShell or Command Prompt.

**How you know it worked**

- The terminal prints that the backend is on `http://localhost:8000` and the frontend is starting.
- Backend is ready when you can open [http://localhost:8000/docs](http://localhost:8000/docs).
- Frontend is ready when [http://localhost:3000](http://localhost:3000) loads (Next.js often prints `Ready` in the terminal).

If port **3000** or **8000** is already in use, stop the other program using that port, or close the old ChoreShare terminal and try again.

### Option B — two terminals (macOS / Linux)

Use this if `./start.sh` fails or you want to see backend and frontend logs separately.

**Terminal 1 — backend**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --env-file .env
```

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev
```

If you change an env file, stop the servers and start them again. Next.js only reads `.env.local` at startup.

---

## 5. Try the app (smoke-test)

1. Open [http://localhost:3000](http://localhost:3000) and click **Sign in with Google**. Finish Google’s prompts. You should land back in the app (via `/auth/callback`) signed in as yourself.
2. On **Your households**, choose **Create group**, give it a name, then open the group. (Or **Join group** with a 6-character invite code from someone else.)
3. On the household home / chores view, use **Add chore**, then **Claim** and **Complete** on that chore.
4. Optionally open **Rewards** → **Add reward**, and check **Leaderboard**.

**Optional multi-user check:** copy the household invite code from **Members** (or the create-group success screen), open an incognito window, sign in with a second Google account that you added as a Google test user, and **Join group** with that code.

---

## 6. Run the tests

Install dependencies once first (`./start.sh` or the manual steps above). Backend tests use an in-memory database and do **not** need Supabase or Google.

From the repo root:

```bash
(cd backend && .venv/bin/pytest)
(cd frontend && npm test -- --run)
```

On Windows (Git Bash), if the backend command fails, try:

```bash
(cd backend && .venv/Scripts/pytest)
```

You should see pytest and Vitest finish with passing results (no failed tests).

---

## Troubleshooting

| What you see | Fix |
|---|---|
| `python3: command not found` / venv fails | Install Python 3.10+ and use `python3`, not `python`. |
| `Permission denied` for `./start.sh` | Run `chmod +x start.sh`, then try again. |
| Nothing useful when running `./start.sh` on Windows | Use Git Bash, not PowerShell or CMD. |
| Port already in use | Stop whatever is on 3000/8000, or close an old ChoreShare process, then restart. |
| "Sign-in is not set up" on the login page | `frontend/.env.local` is missing values or has wrong variable names. Fix, save, and restart. |
| 503 / "Sign-in needs a configured Supabase project" | `backend/.env` is missing real `SUPABASE_URL` / `SUPABASE_KEY`. Placeholders do not count. |
| Google “access blocked” / app not verified | Add your Google account as a **Test user** on the OAuth consent screen (Testing mode). |
| "Failed to fetch" in the UI | Backend is down or misconfigured. Check the backend terminal output. |
| "Invalid API key" | Secret vs publishable key swapped, or a key was copied incompletely. |
| Google `redirect_uri_mismatch` | Google redirect URI must match `https://<project-ref>.supabase.co/auth/v1/callback` exactly. |
| Tables/columns missing after an older setup | For a **brand-new** project, re-run the full SQL in step 2A. Only if you already had an older ChoreShare database, run [`backend/schema.sql`](backend/schema.sql) (it adds missing columns). |
