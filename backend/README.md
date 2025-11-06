# SlotSwapper Backend

Simple Node.js + Express backend using lowdb (JSON file) for storage. Includes:
- JWT auth (change JWT_SECRET env var)
- Signup / Login
- Events CRUD
- Swap request logic (create, accept, reject)

Run:
```
cd backend
npm install
node server.js
```

Seed sample data:
POST http://localhost:4000/api/seed