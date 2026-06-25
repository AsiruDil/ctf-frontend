import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Shield, Terminal, Key } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !tokenInput) {
      toast.error('Both fields are required!');
      return;
    }

    setLoading(true);
    const result = await login(username, tokenInput);
    setLoading(false);

    if (result.success) {
      toast.success('Access Granted. Synchronization online.');
    } else {
      toast.error(result.error || 'Invalid credentials');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white p-4 relative overflow-hidden font-mono">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,#ef4444_5%,transparent_100%)] opacity-10"></div>

      <div className="w-full max-w-md relative z-10">
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-red-500/20 rounded p-8 shadow-[0_0_50px_rgba(239,68,68,0.1)]">
          <div className="flex flex-col items-center mb-8">
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded mb-3 animate-pulse">
              <Shield className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-widest text-red-500 uppercase">
              ANIMUS LOGIN
            </h1>
            <p className="text-zinc-500 text-xs mt-1">SECURE ACCESS TERMINAL</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[10px] text-zinc-400 uppercase tracking-widest mb-2">
                Initiate ID (Username)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. EmpTeamAlpha"
                  className="block w-full px-3 py-3 bg-zinc-950 border border-zinc-800 rounded text-white placeholder-zinc-700 focus:outline-none focus:border-red-500 transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-zinc-400 uppercase tracking-widest mb-2">
                Decryption Token
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="EMP-TOKEN-XXXX"
                  className="block w-full px-3 py-3 bg-zinc-950 border border-zinc-800 rounded text-white placeholder-zinc-700 focus:outline-none focus:border-red-500 transition-all text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded transition-all shadow-[0_0_15px_rgba(239,68,68,0.2)] disabled:opacity-50 text-xs uppercase tracking-widest"
            >
              {loading ? 'INITIALIZING INTERFACE...' : 'AUTHENTICATE SESSION'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
