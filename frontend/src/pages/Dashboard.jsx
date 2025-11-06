import React, {useEffect, useState} from 'react';
const API = 'http://localhost:4000/api';

function Card({children}){
  return <div className="bg-white rounded-xl shadow p-4">{children}</div>;
}

export default function Dashboard({ token }){
  const [events, setEvents] = useState([]);
  const [newEvent, setNewEvent] = useState({title:'', startTime:'', endTime:''});
  const [loading, setLoading] = useState(false);

  useEffect(()=>{ if(token) load(); }, [token]);

  async function api(path, method='GET', body){
    const headers = {'content-type':'application/json'};
    if(token) headers['authorization'] = 'Bearer ' + token;
    const res = await fetch(API+path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return res.json();
  }

  async function load(){ setLoading(true); const ev = await api('/events'); setEvents(ev||[]); setLoading(false); }

  async function create(e){
    e.preventDefault();
    await api('/events','POST', newEvent);
    setNewEvent({title:'', startTime:'', endTime:''});
    load();
  }

  async function makeSwappable(id){
    await api('/events/'+id,'PUT',{ status:'SWAPPABLE' });
    load();
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        <Card>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">My Events</h3>
            <button onClick={load} className="text-sm text-indigo-600">Refresh</button>
          </div>
          {loading ? <p className="text-sm text-gray-500">Loading...</p> : (
            <div className="mt-4 space-y-3">
              {events.length===0 && <p className="text-sm text-gray-500">No events yet.</p>}
              {events.map(ev=> (
                <div key={ev.id} className="flex justify-between items-center border rounded-md p-3">
                  <div>
                    <div className="font-medium">{ev.title}</div>
                    <div className="text-sm text-gray-500">{ev.startTime} → {ev.endTime}</div>
                    <div className="mt-1 text-xs inline-block px-2 py-1 rounded-full ">
                      <span className={ev.status==='SWAPPABLE' ? 'bg-green-100 text-green-800 px-2 py-0.5 rounded-full' : 'bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full'}>{ev.status}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {ev.status === 'BUSY' && <button onClick={()=>makeSwappable(ev.id)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm">Make Swappable</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-lg font-semibold mb-3">Create Event</h3>
          <form onSubmit={create} className="grid grid-cols-1 gap-2">
            <input required placeholder="Title" value={newEvent.title} onChange={e=>setNewEvent({...newEvent,title:e.target.value})} className="w-full border rounded-md px-3 py-2"/>
            <input required placeholder="Start time (ISO)" value={newEvent.startTime} onChange={e=>setNewEvent({...newEvent,startTime:e.target.value})} className="w-full border rounded-md px-3 py-2"/>
            <input required placeholder="End time (ISO)" value={newEvent.endTime} onChange={e=>setNewEvent({...newEvent,endTime:e.target.value})} className="w-full border rounded-md px-3 py-2"/>
            <div className="pt-2"><button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md">Create Event</button></div>
          </form>
        </Card>
      </div>

      <div>
        <Card>
          <h3 className="text-lg font-semibold">Quick Tips</h3>
          <ul className="mt-2 text-sm text-gray-600 space-y-2">
            <li>Mark an event as <b>SWAPPABLE</b> to offer it in the marketplace.</li>
            <li>Use the Marketplace to request swaps from other users.</li>
            <li>Accepting a swap exchanges the event owners.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}