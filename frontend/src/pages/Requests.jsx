import React, {useEffect, useState} from 'react';

const API = 'http://localhost:4000/api';

function Card({children}){ return <div className="bg-white rounded-xl shadow p-4">{children}</div> }

export default function Requests({ token }){
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(()=>{ if(token) load(); }, [token]);

  async function api(path, method='GET', body){
    const headers = {'content-type':'application/json'};
    if(token) headers['authorization'] = 'Bearer ' + token;
    const res = await fetch(API+path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return res.json();
  }

  async function load(){ setLoading(true); const data = await api('/swap-requests'); setIncoming(data.incoming||[]); setOutgoing(data.outgoing||[]); setLoading(false); }

  async function respond(id, accept){
    await api('/swap-response/'+id,'POST',{ accept });
    load();
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div>
        <Card>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Incoming Requests</h3>
            <button onClick={load} className="text-sm text-indigo-600">Refresh</button>
          </div>
          <div className="mt-4 space-y-3">
            {incoming.length===0 && <p className="text-sm text-gray-500">No incoming requests.</p>}
            {incoming.map(r=> (
              <div key={r.id} className="border rounded-md p-3 flex justify-between items-center">
                <div className="text-sm">
                  <div className="font-medium">From: {r.requesterId}</div>
                  <div className="text-xs text-gray-500">MySlot: {r.theirSlotId} · TheirSlot: {r.mySlotId}</div>
                  <div className="text-xs text-gray-400">Status: {r.status}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>respond(r.id,true)} className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-md text-sm">Accept</button>
                  <button onClick={()=>respond(r.id,false)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md text-sm">Reject</button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div>
        <Card>
          <h3 className="text-lg font-semibold">Outgoing Requests</h3>
          <div className="mt-4 space-y-3">
            {outgoing.length===0 && <p className="text-sm text-gray-500">No outgoing requests.</p>}
            {outgoing.map(r=> (
              <div key={r.id} className="border rounded-md p-3">
                <div className="text-sm font-medium">To: {r.receiverId}</div>
                <div className="text-xs text-gray-500">MySlot: {r.mySlotId} · TheirSlot: {r.theirSlotId}</div>
                <div className="text-xs text-gray-400">Status: {r.status}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}