#!/usr/bin/env bash
# Starts the ChoreShare backend (port 8000) and frontend (port 3000) together.
# Installs dependencies the first time. Press Ctrl+C to stop both.

set -e
cd "$(dirname "$0")"

# Check the env files exist before doing anything else.
missing=0
if [ ! -f backend/.env ]; then
  echo "Missing backend/.env. Copy backend/.env.example to backend/.env and fill it in."
  missing=1
fi
if [ ! -f frontend/.env.local ]; then
  echo "Missing frontend/.env.local. Copy frontend/.env.example to frontend/.env.local and fill it in."
  missing=1
fi
[ "$missing" -eq 0 ] || exit 1

# Backend dependencies (first run only).
if [ ! -d backend/.venv ]; then
  echo "Setting up the backend (first run only)..."
  python3 -m venv backend/.venv
  if [ -d backend/.venv/Scripts ]; then bin=backend/.venv/Scripts; else bin=backend/.venv/bin; fi
  "$bin/pip" install -r backend/requirements.txt
fi
if [ -d backend/.venv/Scripts ]; then bin=.venv/Scripts; else bin=.venv/bin; fi

# Frontend dependencies (first run only).
if [ ! -d frontend/node_modules ]; then
  echo "Setting up the frontend (first run only)..."
  (cd frontend && npm install)
fi

# Stop the backend when this script exits.
cleanup() {
  [ -n "$backend_pid" ] && kill "$backend_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting the backend on http://localhost:8000"
(cd backend && exec "$bin/uvicorn" main:app --reload --env-file .env) &
backend_pid=$!

echo "Starting the frontend on http://localhost:3000"
cd frontend
npm run dev
