# SlotSwapper - Minimal Fullstack Implementation

This repository includes a minimal, runnable full-stack implementation of the SlotSwapper assignment.

## Backend
- Node.js + Express using lowdb (JSON) storage
- JWT auth
- Endpoints: auth, events CRUD, swappable slots, swap requests
- Start backend:
  ```
  cd backend
  npm install
  node server.js
  ```
- Seed sample users/events: POST /api/seed

## Frontend
- React (Vite)
- Simple UI to sign up/login, create events, make swappable, view marketplace, and respond to requests
- Start frontend:
  ```
  cd frontend
  npm install
  npm run start
  ```

## Notes
- This is a minimal implementation designed for local testing. For production, swap lowdb for a proper DB (Postgres/Mongo), set a secure JWT secret, and add validation and tests.