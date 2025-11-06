import React, { useState, useEffect } from 'react';

const API = 'http://localhost:5000/api'; // Fixed backend port

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const save = (t) => { localStorage.setItem('token', t); setToken(t); };
  const logout = () => { localStorage.removeItem('token'); setToken(null); };
  return { token, save, logout };
}

function Auth({ onLogin }) {
  const [email, setEmail] = useState('alice@example.com');
  const [password, setPassword] = useState('password');
  const [name, setName] = useState('');
  const [mode, setMode] = useState('login');

  async function submit(e) {
    e.preventDefault();
    const url = API + (mode === 'login' ? '/auth/login' : '/auth/signup');
    const body = mode === 'login' ? { email, password } : { name, email, password };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok) {
      onLogin(data.token);
    } else {
      alert(data.error || JSON.stringify(data));
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h3>{mode === 'login' ? 'Login' : 'Sign Up'}</h3>
      <form onSubmit={submit}>
        {mode === 'signup' && <div><input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} /></div>}
        <div><input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div><input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /></div>
        <button type="submit">{mode === 'login' ? 'Login' : 'Sign Up'}</button>
      </form>
      <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        Switch to {mode === 'login' ? 'Sign Up' : 'Login'}
      </button>
    </div>
  );
}

function App() {
  const auth = useAuth();
  const [events, setEvents] = useState([]);
  const [swappables, setSwappables] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [newEvent, setNewEvent] = useState({ title: '', startTime: '', endTime: '' });

  useEffect(() => { if (auth.token) loadData(); }, [auth.token]);

  async function api(path, method = 'GET', body) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth.token) headers['Authorization'] = 'Bearer ' + auth.token;
    const res = await fetch(API + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    return res.json();
  }

  async function loadData() {
    const ev = await api('/events');
    setEvents(ev);
    const sw = await api('/swappable-slots');
    setSwappables(sw);
    const rq = await api('/swap-requests');
    setRequests(rq);
  }

  async function createEvent(e) {
    e.preventDefault();
    if (!newEvent.title || !newEvent.startTime || !newEvent.endTime) {
      alert('All fields are required!');
      return;
    }
    await api('/events', 'POST', newEvent);
    setNewEvent({ title: '', startTime: '', endTime: '' });
    await loadData();
  }

  async function makeSwappable(id) {
    await api('/events/' + id, 'PUT', { status: 'SWAPPABLE' });
    await loadData();
  }

  async function sendSwap(theirSlotId) {
    const my = events.find(x => x.status === 'SWAPPABLE');
    if (!my) {
      alert('You must have at least one SWAPPABLE slot. Mark one from My Events.');
      return;
    }
    const res = await api('/swap-request', 'POST', { mySlotId: my.id, theirSlotId });
    if (res.error) alert(res.error); else { alert('Request sent'); await loadData(); }
  }

  async function respond(id, accept) {
    await api('/swap-response/' + id, 'POST', { accept });
    await loadData();
  }

  if (!auth.token) {
    return (
      <div>
        <h1>SlotSwapper</h1>
        <Auth onLogin={auth.save} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 40, padding: 20 }}>
      <div style={{ flex: 1 }}>
        <h2>My Events</h2>
        <form onSubmit={createEvent}>
          <input type="text" placeholder="Title" value={newEvent.title} onChange={e => setNewEvent({ ...newEvent, title: e.target.value })} />
          <input type="datetime-local" placeholder="Start Time" value={newEvent.startTime} onChange={e => setNewEvent({ ...newEvent, startTime: e.target.value })} />
          <input type="datetime-local" placeholder="End Time" value={newEvent.endTime} onChange={e => setNewEvent({ ...newEvent, endTime: e.target.value })} />
          <button type="submit">Create</button>
        </form>
        <ul>
          {events.map(ev => (
            <li key={ev.id}>
              <b>{ev.title}</b> [{ev.startTime} - {ev.endTime}] <i>{ev.status}</i>
              {ev.status === 'BUSY' && <button onClick={() => makeSwappable(ev.id)}>Make Swappable</button>}
            </li>
          ))}
        </ul>
      </div>

      <div style={{ flex: 1 }}>
        <h2>Marketplace (Swappable Slots)</h2>
        <button onClick={loadData}>Refresh</button>
        <ul>
          {swappables.map(s => (
            <li key={s.id}>
              <b>{s.title}</b> by {s.userId} [{s.startTime}]
              <button onClick={() => sendSwap(s.id)}>Request Swap</button>
            </li>
          ))}
        </ul>

        <h3>Requests</h3>
        <h4>Incoming</h4>
        <ul>
          {requests.incoming.map(r => (
            <li key={r.id}>
              From: {r.requesterId} mySlot:{r.mySlotId} theirSlot:{r.theirSlotId}
              <button onClick={() => respond(r.id, true)}>Accept</button>
              <button onClick={() => respond(r.id, false)}>Reject</button>
            </li>
          ))}
        </ul>
        <h4>Outgoing</h4>
        <ul>
          {requests.outgoing.map(r => (
            <li key={r.id}>{r.status} to {r.receiverId}</li>
          ))}
        </ul>

        <button onClick={() => { auth.logout(); setEvents([]); setSwappables([]); setRequests({incoming:[], outgoing:[]}); }}>Logout</button>
      </div>
    </div>
  );
}

export default App;
