import React, {useEffect, useState} from 'react';

const API = 'http://localhost:4000/api';

function Card({children}){ return <div className="bg-white rounded-xl shadow p-4">{children}</div> }

export default function Marketplace({ token }){
  const [swappables, setSwappables] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(()=>{ if(token) load(); }, [token]);

  async function api(path, method='GET', body){
    const headers = {'content-type':'application/json'};
    if(token) headers['authorization'] = 'Bearer ' + token;
    const res = await fetch(API+path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return res.json();
  }

  async function load(){ setLoading(true); const s = await api('/swappable-slots'); const me = await api('/events'); setSwappables(s||[]); setMyEvents(me||[]); setLoading(false); }

  async function requestSwap(theirSlotId){
    const my = myEvents.find(x=>x.status==='SWAPPABLE');
    if(!my){ alert('You must have at least one SWAPPABLE slot. Mark one in My Events.'); return; }
    const res = await api('/swap-request','POST',{ mySlotId: my.id, theirSlotId });
    if(res.error) alert(res.error); else { alert('Swap request sent'); load(); }
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2">
        <Card>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Marketplace</h3>
            <button onClick={load} className="text-sm text-indigo-600">Refresh</button>
          </div>
          {loading ? <p className="text-sm text-gray-500">Loading...</p> : (
            <div className="mt-4 space-y-3">
              {swappables.length===0 && <p className="text-sm text-gray-500">No available slots right now.</p>}
              {swappables.map(s=> (
                <div key={s.id} className="flex justify-between items-center border rounded-md p-3">
                  <div>
                    <div className="font-medium">{s.title}</div>
                    <div className="text-sm text-gray-500">{s.startTime} → {s.endTime || ''}</div>
                    <div className="text-xs text-gray-500">Owner: {s.userId}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>requestSwap(s.id)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm">Request Swap</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <div>
        <Card>
          <h3 className="text-lg font-semibold">Your SWAPPABLE Slots</h3>
          <div className="mt-3 space-y-2">
            {myEvents.filter(e=>e.status==='SWAPPABLE').map(e=> (
              <div key={e.id} className="border rounded-md p-2 text-sm">
                <div className="font-medium">{e.title}</div>
                <div className="text-gray-600 text-xs">{e.startTime}</div>
              </div>
            ))}
            {myEvents.filter(e=>e.status==='SWAPPABLE').length===0 && <p className="text-sm text-gray-500">You have no swappable slots.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}