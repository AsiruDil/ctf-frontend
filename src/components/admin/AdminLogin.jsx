import React, { useState } from 'react';
import toast from 'react-hot-toast';
import AdminDashboard from './AdminDashboard';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminToken, setAdminToken] = useState(localStorage.getItem('admin_token'));
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      localStorage.setItem('admin_token', data.token);
      setAdminToken(data.token);
      toast.success("Admin authenticated");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setAdminToken(null);
  };

  if (adminToken) {
    return <AdminDashboard token={adminToken} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center font-mono text-white p-4">
      <div className="w-full max-w-md bg-zinc-950 border border-red-500/50 p-8 rounded shadow-[0_0_30px_rgba(239,68,68,0.2)]">
        <h2 className="text-2xl font-bold text-red-500 tracking-widest text-center mb-2 uppercase">System Override</h2>
        <p className="text-xs text-zinc-500 text-center mb-8 uppercase tracking-widest">Admin authentication required</p>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-2 uppercase tracking-widest">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-red-500 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-2 uppercase tracking-widest">Passphrase</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded px-4 py-3 focus:outline-none focus:border-red-500 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-500 text-black font-bold uppercase tracking-widest py-3 rounded transition-colors"
          >
            {loading ? 'Authenticating...' : 'Authorize'}
          </button>
        </form>
      </div>
    </div>
  );
}
