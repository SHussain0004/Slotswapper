import React, {useState} from 'react';

const API = 'http://localhost:4000/api';

export default function AuthPage({ onLogin }){
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alice@example.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);

  async function submit(e){
    e.preventDefault();
    setLoading(true);
    const url = API + (mode === 'login' ? '/auth/login' : '/auth/signup');
    const body = mode === 'login' ? { email, password } : { name, email, password };
    const res = await fetch(url, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body) });
    const data = await res.json();
    setLoading(false);
    if(res.ok){ onLogin(data.token); } else { alert(data.error || JSON.stringify(data)); }
  }

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-xl shadow">
      <h2 className="text-2xl font-semibold mb-4">{mode==='login' ? 'Sign in' : 'Create account'}</h2>
      <form onSubmit={submit} className="space-y-3">
        {mode==='signup' && (
          <div>
            <label className="block text-sm text-gray-700">Name</label>
            <input className="w-full border rounded-md px-3 py-2 mt-1" value={name} onChange={e=>setName(e.target.value)} />
          </div>
        )}
        <div>
          <label className="block text-sm text-gray-700">Email</label>
          <input className="w-full border rounded-md px-3 py-2 mt-1" value={email} onChange={e=>setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-gray-700">Password</label>
          <input type="password" className="w-full border rounded-md px-3 py-2 mt-1" value={password} onChange={e=>setPassword(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <button disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md">{loading ? 'Please wait...' : (mode==='login' ? 'Sign in' : 'Create account')}</button>
          <button type="button" onClick={()=>setMode(mode==='login'?'signup':'login')} className="text-sm text-gray-600 underline">{mode==='login' ? 'Create account' : 'Back to sign in'}</button>
        </div>
      </form>
      <p className="mt-3 text-xs text-gray-500">Tip: try <b>alice@example.com</b> or <b>bob@example.com</b> with password <b>password</b> after seeding backend.</p>
    </div>
  );
}