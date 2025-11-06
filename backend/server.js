import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';
import { LowSync, JSONFileSync } from 'lowdb';

// Fix __dirname for ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(bodyParser.json());

const SECRET = process.env.JWT_SECRET || 'change-this-secret';

// Lowdb setup using synchronous adapter (avoids .tmp rename issues)
const dbFile = path.join(__dirname, 'db.json');
const adapter = new JSONFileSync(dbFile);
const db = new LowSync(adapter);

// Initialize DB
db.read();
db.data ||= { users: [], events: [], swapRequests: [] };
db.write();
console.log('Database initialized successfully');

// Auth middleware
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Missing authorization header' });

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'Invalid authorization header' });

  try {
    const payload = jwt.verify(parts[1], SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Auth routes
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'name,email,password required' });

  db.read();
  const exists = db.data.users.find(u => u.email === email);
  if (exists) return res.status(400).json({ error: 'Email already in use' });

  const hash = await bcrypt.hash(password, 10);
  const user = { id: nanoid(), name, email, passwordHash: hash };
  db.data.users.push(user);
  db.write();

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, SECRET, { expiresIn: '7d' });
  res.json({ token });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email,password required' });

  db.read();
  const user = db.data.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// Event CRUD
app.get('/api/events', authMiddleware, (req, res) => {
  db.read();
  const events = db.data.events.filter(e => e.userId === req.user.id);
  res.json(events);
});

app.post('/api/events', authMiddleware, (req, res) => {
  const { title, startTime, endTime } = req.body;
  if (!title || !startTime || !endTime) return res.status(400).json({ error: 'title,startTime,endTime required' });

  db.read();
  const event = { id: nanoid(), userId: req.user.id, title, startTime, endTime, status: 'BUSY' };
  db.data.events.push(event);
  db.write();
  res.json(event);
});

app.put('/api/events/:id', authMiddleware, (req, res) => {
  const id = req.params.id;
  const { title, startTime, endTime, status } = req.body;

  db.read();
  const ev = db.data.events.find(e => e.id === id && e.userId === req.user.id);
  if (!ev) return res.status(404).json({ error: 'Event not found' });

  if (title) ev.title = title;
  if (startTime) ev.startTime = startTime;
  if (endTime) ev.endTime = endTime;
  if (status) ev.status = status;

  db.write();
  res.json(ev);
});

// Swappable slots
app.get('/api/swappable-slots', authMiddleware, (req, res) => {
  db.read();
  const slots = db.data.events.filter(e => e.status === 'SWAPPABLE' && e.userId !== req.user.id);
  res.json(slots);
});

// Swap requests
app.post('/api/swap-request', authMiddleware, (req, res) => {
  const { mySlotId, theirSlotId } = req.body;
  if (!mySlotId || !theirSlotId) return res.status(400).json({ error: 'mySlotId and theirSlotId required' });

  db.read();
  const mySlot = db.data.events.find(e => e.id === mySlotId && e.userId === req.user.id);
  const theirSlot = db.data.events.find(e => e.id === theirSlotId);
  if (!mySlot) return res.status(404).json({ error: 'My slot not found' });
  if (!theirSlot) return res.status(404).json({ error: 'Their slot not found' });
  if (mySlot.status !== 'SWAPPABLE' || theirSlot.status !== 'SWAPPABLE') return res.status(400).json({ error: 'Both slots must be SWAPPABLE' });

  const swap = {
    id: nanoid(),
    requesterId: req.user.id,
    receiverId: theirSlot.userId,
    mySlotId,
    theirSlotId,
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };

  db.data.swapRequests.push(swap);
  mySlot.status = 'SWAP_PENDING';
  theirSlot.status = 'SWAP_PENDING';
  db.write();
  res.json(swap);
});

app.get('/api/swap-requests', authMiddleware, (req, res) => {
  db.read();
  const incoming = db.data.swapRequests.filter(s => s.receiverId === req.user.id);
  const outgoing = db.data.swapRequests.filter(s => s.requesterId === req.user.id);
  res.json({ incoming, outgoing });
});

app.post('/api/swap-response/:id', authMiddleware, (req, res) => {
  const id = req.params.id;
  const { accept } = req.body;

  db.read();
  const swap = db.data.swapRequests.find(s => s.id === id);
  if (!swap) return res.status(404).json({ error: 'SwapRequest not found' });
  if (swap.receiverId !== req.user.id) return res.status(403).json({ error: 'Not authorized to respond' });
  if (swap.status !== 'PENDING') return res.status(400).json({ error: 'SwapRequest not pending' });

  const mySlot = db.data.events.find(e => e.id === swap.mySlotId);
  const theirSlot = db.data.events.find(e => e.id === swap.theirSlotId);
  if (!mySlot || !theirSlot) return res.status(500).json({ error: 'Slots missing' });

  if (accept) {
    const tmpOwner = mySlot.userId;
    mySlot.userId = theirSlot.userId;
    theirSlot.userId = tmpOwner;
    mySlot.status = 'BUSY';
    theirSlot.status = 'BUSY';
    swap.status = 'ACCEPTED';
    swap.resolvedAt = new Date().toISOString();
  } else {
    swap.status = 'REJECTED';
    swap.resolvedAt = new Date().toISOString();
    mySlot.status = 'SWAPPABLE';
    theirSlot.status = 'SWAPPABLE';
  }

  db.write();
  res.json({ success: true, swap });
});

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Seed data
app.post('/api/seed', async (req, res) => {
  db.read();
  if (db.data.users.length > 0) return res.json({ seeded: false, reason: 'already seeded' });

  const u1 = { id: nanoid(), name: 'Alice', email: 'alice@example.com', passwordHash: await bcrypt.hash('password', 10) };
  const u2 = { id: nanoid(), name: 'Bob', email: 'bob@example.com', passwordHash: await bcrypt.hash('password', 10) };
  db.data.users.push(u1, u2);

  const e1 = { id: nanoid(), userId: u1.id, title: 'Team Meeting', startTime: '2025-11-10T10:00:00Z', endTime: '2025-11-10T11:00:00Z', status: 'SWAPPABLE' };
  const e2 = { id: nanoid(), userId: u2.id, title: 'Focus Block', startTime: '2025-11-12T14:00:00Z', endTime: '2025-11-12T15:00:00Z', status: 'SWAPPABLE' };
  db.data.events.push(e1, e2);

  db.write();
  res.json({ seeded: true });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
