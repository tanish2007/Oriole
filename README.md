
# ChoreShare

ChoreShare is a web application for households that share chores. Members post chores worth points, claim and complete them to earn points, and spend those points on rewards. A leaderboard ranks household members based on points earned each week and month.

**Who this is for:** The project customer, course staff, and anyone evaluating ChoreShare by installing and using it on their own machine.

**What you need before you start**

- About **20–40 minutes** for first-time setup (Supabase and Google configuration take most of that time).
- A free [Supabase](https://supabase.com) account and a free [Google Cloud](https://console.cloud.google.com) project.
- Your own Google account to sign in.

There is no guest mode. The application requires **Sign in with Google**, which requires your own Supabase project and Google OAuth client.

**Technology stack:** Next.js, React, TypeScript, FastAPI, Python, PostgreSQL, and Supabase Authentication.

## Quick path

1. Install Python 3.10+, Node.js 20.9+, and Git (see [Prerequisites](#prerequisites)).
2. Clone the repository and `cd Oriole`.
3. Create a Supabase project, run the [SQL](#a-create-the-project-and-tables), configure Google OAuth, and enable Google authentication in Supabase.
4. Copy the example environment files and enter your credentials.
5. Run `chmod +x start.sh` once, then `./start.sh`.
6. Open [http://localhost:3000](http://localhost:3000), sign in, create a household, and add a chore.
7. Follow the [smoke-test walkthrough](#5-try-the-app-smoke-test) to evaluate the application.
8. (Optional) Run the [automated tests](#6-run-the-tests).

---

## Prerequisites

You need a terminal, Python, Node.js, and Git. If you already have them, skip ahead after the version checks.

### Terminal

- **macOS:** Open **Terminal** (Spotlight → "Terminal").
- **Linux:** Open your usual terminal application.
- **Windows:** Install [Git for Windows](https://git-scm.com/downloads), then open **Git Bash** (not PowerShell or Command Prompt). `./start.sh` requires Bash.

### Python 3.10 or newer

1. Check your installed version:

   ```bash
   python3 --version
   ```

   You should see `Python 3.10.x` or higher. If the command is not found or the version is below 3.10, install Python.

2. Install if needed:

   - **macOS / Windows:** Download the installer from [python.org/downloads](https://www.python.org/downloads/). On Windows, check **Add python.exe to PATH** during setup, then open a new terminal.
   - **Linux (Debian/Ubuntu):**

     ```bash
     sudo apt update && sudo apt install -y python3 python3-venv python3-pip
     ```

   - **Linux (Fedora):**

     ```bash
     sudo dnf install -y python3 python3-pip
     ```

3. Confirm the installation:

   ```bash
   python3 --version
   ```

### Node.js 20.9 or newer

npm ships with Node.js and does not need to be installed separately.

1. Check your installed versions:

   ```bash
   node --version
   npm --version
   ```

   You should have Node.js `v20.9.0` or higher.

2. Install if needed using the **LTS** download for your operating system at [nodejs.org](https://nodejs.org/). Run the installer or follow the provided Linux installation instructions, then open a new terminal.

3. Confirm the installation:

   ```bash
   node --version
   npm --version
   ```

### Git

Check whether Git is installed:

```bash
git --version
```

If the command fails:

- **macOS:** Run `xcode-select --install` or install from [git-scm.com](https://git-scm.com/downloads).
- **Windows:** Git is included with [Git for Windows](https://git-scm.com/downloads).
- **Linux (Debian/Ubuntu):**

  ```bash
  sudo apt install -y git
  ```

---

## 1. Get the code

Clone the project repository:

```bash
git clone https://github.com/tanish2007/Oriole.git
cd Oriole
```

Alternatively, download the ZIP file from [github.com/tanish2007/Oriole](https://github.com/tanish2007/Oriole), extract it, and navigate into the extracted folder.

You should now be in the repository root, which contains `backend/`, `frontend/`, and `start.sh`.

Check with:

```bash
ls
```

---

## 2. Create the environment files

From the repository root, copy the provided example files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

On Windows, you can alternatively copy each `.env.example` file in File Explorer and rename the copies to `.env` (backend) and `.env.local` (frontend).

Open both new files in a text editor (VS Code, TextEdit, Notepad, nano, etc.). Replace every placeholder with your actual configuration values, then save.

### Backend environment file

**`backend/.env`**

```env
SUPABASE_URL=https://abcdefghijklmnop.supabase.co
SUPABASE_KEY=your-supabase-secret-key
DATABASE_URL=postgresql://username:password@host:5432/database
```

### Frontend environment file

**`frontend/.env.local`**

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=your-supabase-publishable-key
```

### Important configuration rules

- Both environment files must use the **same Supabase project URL**.
- The backend receives the **secret** key.
- The frontend receives the **publishable** key.
- Never place the backend secret key in a `NEXT_PUBLIC_` environment variable.
- Replace all placeholder values with actual credentials.
- Do not commit `.env` or `.env.local` files. These files are ignored under `backend/` and `frontend/`.
- Restart the application after changing environment variables.

For local evaluation, use a dedicated Supabase project and avoid storing sensitive or production data.

---

## 3. Optional: Set up Supabase and Google sign-in 

Follow these steps if you want to recreate the database and configure authentication. 

### A. Create the project and tables

1. Go to [supabase.com](https://supabase.com), sign in, and create a **New project**. Choose a project name and database password, then wait until the project is ready.
2. Open **SQL Editor**, paste **all** of the SQL below, and click **Run**. The query should complete without errors.
3. Note your **project ref**, which is the subdomain in `https://<project-ref>.supabase.co`.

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

This schema creates the five primary database tables used by ChoreShare: `users`, `groups`, `group_members`, `chores`, and `rewards`.

### B. Create a Google OAuth client

1. Open [Google Cloud Console](https://console.cloud.google.com). Create a project (or select an existing one) and name it something like `ChoreShare`.

2. Open **APIs & Services** → **OAuth consent screen** (sometimes under **Google Auth Platform**). Configure:

   - **App name:** ChoreShare
   - **User support email:** Your email
   - **Contact email:** Your email
   - **Audience:** External

3. If the application remains in **Testing** mode, open **Audience** (or **Test users**) and add the Google accounts you will use to sign in.

   Otherwise, Google may display an "access blocked" or "app has not completed verification" message.

4. Go to **Clients** (or **Credentials**) → **Create client** / **OAuth client ID**:

   - **Application type:** Web application
   - **Name:** ChoreShare Web
   - **Authorized redirect URIs:** Add exactly:

     ```
     https://<project-ref>.supabase.co/auth/v1/callback
     ```

     Replace `<project-ref>` with your Supabase project reference. Leave Authorized JavaScript origins empty.

5. Create the client and copy the **Client ID** and **Client secret**.

### C. Enable Google in Supabase

1. In Supabase, navigate to **Authentication** → **Sign In / Providers** → **Google**.
2. Enable Google authentication and paste the Client ID and Client secret obtained from Google Cloud. Save your changes.
3. Navigate to **Authentication** → **URL Configuration** and configure:

   - **Site URL:**

     ```
     http://localhost:3000
     ```

   - **Redirect URLs:** Add:

     ```
     http://localhost:3000/auth/callback
     ```

### D. Copy the API keys

1. In Supabase, navigate to **Project Settings** → **API Keys** (older interface: **API**).
2. Copy the **Project URL**, which is used in both environment files.
3. Copy the **Publishable** key (older name: **anon**) for the frontend.
4. Copy the **Secret** key (older name: **service_role**) for the backend. Click **Reveal** if necessary.

> **Security:** The backend secret key and Google OAuth client secret must remain private. Never commit them to GitHub, include them in frontend code, or share them publicly.

---

## 4. Run the app

### Option A — one command (recommended)

From the repository root, make the startup script executable once, then start the application:

```bash
chmod +x start.sh
./start.sh
```

The first run creates a Python virtual environment, installs backend and frontend dependencies, and starts both servers. This may take a few minutes.

Subsequent runs should start more quickly.

Press **Ctrl+C** in the terminal to stop the application.

On Windows, use **Git Bash**, not PowerShell or Command Prompt. If the startup script encounters platform-specific issues, consult the troubleshooting section.

### How to verify that the application is running

| Component | URL | Expected result |
|---|---|---|
| Frontend | [http://localhost:3000](http://localhost:3000) | ChoreShare login page loads |
| Backend | [http://localhost:8000/docs](http://localhost:8000/docs) | FastAPI interactive API documentation loads |

The terminal should indicate that the backend is running on port `8000` and the frontend is running on port `3000`.

If either port is already in use, stop the other program using that port or close the previous ChoreShare process and try again.

### Option B — two terminals (macOS / Linux)

Use this option if `./start.sh` fails or if you want to view backend and frontend logs separately.

**Terminal 1 — Backend**

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --env-file .env
```

**Terminal 2 — Frontend**

From the repository root:

```bash
cd frontend
npm install
npm run dev
```

Keep both terminals running while using the application.

Open [http://localhost:3000](http://localhost:3000) in your browser.

If you change an environment file, stop and restart the corresponding server. Next.js reads `.env.local` when the application starts.

---

## 5. Try the app (smoke-test)

Once both servers are running, follow the walkthrough below to evaluate ChoreShare's primary functionality.

### 1. Authentication and account creation

- Open [http://localhost:3000](http://localhost:3000).
- Click **Sign in with Google**.
- Complete Google's authentication prompts.

You should return to ChoreShare through `/auth/callback`, signed in with your Google account. An application account is automatically created upon your first successful login.

### 2. Household creation and membership

- On **Your households**, choose **Create group**.
- Enter a household name and open the newly created household.
- Locate the household's six-character invitation code.

Alternatively, select **Join group** and enter an existing household's invitation code.

### 3. Chore management and points

- Open the household home or chores view.
- Select **Add chore**.
- Create a chore with a title, point value, and due date.
- Select **Claim** to assign the chore to yourself.
- Select **Complete** to finish the chore.

Verify that the chore's status changes appropriately and that your points balance increases upon completion.

### 4. Reward creation and redemption

- Open **Rewards**.
- Select **Add reward**.
- Create a reward with a point cost that does not exceed your available points.
- Redeem the reward.

Verify that your points balance decreases and that the redeemed reward is no longer available for redemption.

### 5. Reward history

- Open **Reward History**.
- Verify that your previously redeemed reward appears in the history.

### 6. Calendar

- Open **Calendar**.
- Locate the chore created earlier using its assigned due date.
- Verify that scheduled chores and their completion statuses are displayed.

### 7. Leaderboard

- Open **Leaderboard**.
- View the weekly and monthly rankings.
- Verify that earned points are reflected in the household rankings.

### 8. Household moderation and multi-user functionality

A second Google account can be used to evaluate household membership and permission restrictions.

1. Copy the household invitation code from **Members** or the household creation success screen.
2. Open an incognito or private browsing window.
3. Sign in using a second Google account.

   If your Google OAuth application is in Testing mode, ensure this account has also been added as a test user.

4. Select **Join group** and enter the invitation code.
5. Verify that both accounts can access the same household and its shared functionality.
6. Verify that regular members cannot remove other household members.
7. Verify that users cannot delete chores or rewards created by other members.
8. Verify that the household owner can remove a member.
9. Verify that a regular member can voluntarily leave the household.

These workflows allow the customer to evaluate the major functional requirements of the ChoreShare MVP.

---

## 6. Run the tests

ChoreShare includes automated backend and frontend tests using **pytest** and **Vitest**, respectively.

Install the project dependencies before running the tests using `./start.sh` or the manual installation steps described above.

The automated backend tests use an in-memory database and do **not** require a live Supabase project or Google OAuth configuration.

### Run all automated tests

From the repository root:

```bash
(cd backend && .venv/bin/pytest)
(cd frontend && npm test -- --run)
```

### Backend tests only

From the repository root:

```bash
(cd backend && .venv/bin/pytest)
```

On Windows (Git Bash), if the backend command fails, try:

```bash
(cd backend && .venv/Scripts/pytest)
```

Backend testing covers areas including:

- Authentication and account creation.
- Chore and reward input validation.
- Chore creation, claiming, and completion.
- Points accumulation and reward redemption.
- Household membership and authorization.
- Integration between application features.

### Frontend tests only

From the repository root:

```bash
(cd frontend && npm test -- --run)
```

Frontend testing covers areas including:

- Component behavior and user interactions.
- API client behavior.
- Form validation and error handling.
- Reward visibility and redemption.
- Permission-based interface behavior.
- Regression testing.

### Expected results

pytest and Vitest should complete and display their respective test summaries. A successful test run should report no failed tests.

The automated tests validate application behavior in isolated or mocked environments. The smoke-test walkthrough in Section 5 supplements these tests by evaluating the integrated application using the configured authentication service and database.

---

## Troubleshooting

| What you see | How to resolve it |
|---|---|
| `python3: command not found` or virtual environment creation fails | Install Python 3.10 or newer, ensure Python is available on your PATH, and open a new terminal. |
| `Permission denied` when running `./start.sh` | Run `chmod +x start.sh`, then try again. |
| Startup script does not work on Windows | Use Git Bash rather than PowerShell or Command Prompt. |
| Port already in use | Stop the application using port 3000 or 8000, or close an existing ChoreShare process before restarting. |
| "Sign-in is not set up" on the login page | Check that `frontend/.env.local` exists and contains the correct environment variable names and values. Save and restart the frontend. |
| 503 / "Sign-in needs a configured Supabase project" | Verify that `backend/.env` contains a valid `SUPABASE_URL` and `SUPABASE_KEY`. Placeholder values will not work. |
| Google displays "access blocked" or "app not verified" | Add your Google account as a test user in the OAuth consent screen if the application is in Testing mode. |
| "Failed to fetch" in the interface | Verify that the backend is running at `http://localhost:8000` and check the backend terminal output for errors. |
| "Invalid API key" | Verify that the frontend uses the publishable key and the backend uses the secret key. Check that both keys were copied completely. |
| Google displays `redirect_uri_mismatch` | Ensure the authorized redirect URI in Google Cloud exactly matches `https://<project-ref>.supabase.co/auth/v1/callback`. |
| Tables or columns are missing | For a brand-new Supabase project, run the complete SQL in Section 2A. If you already have an older ChoreShare database, run [`backend/schema.sql`](backend/schema.sql) to add missing columns. |
| Changes to environment variables are not reflected | Stop and restart the frontend and backend servers after saving the environment files. |

If an issue persists, review the frontend and backend terminal output for additional information.

---

## Project Repository

**GitHub:** [github.com/tanish2007/Oriole](https://github.com/tanish2007/Oriole)

Developed by Team Oriole for COMPSCI 320 at the University of Massachusetts Amherst.
