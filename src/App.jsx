import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import AdminLogin from './components/admin/AdminLogin';
import MapScreen from './components/MapScreen';
import Leaderboard from './components/Leaderboard';
import { Toaster } from 'react-hot-toast';
import { LayoutGrid, Trophy, Terminal, Info, LogOut } from 'lucide-react';

export default function App() {
  const { user, token, loading, logout } = useAuth();
  const [leaderboardScores, setLeaderboardScores] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [activeTab, setActiveTab] = useState('map'); // 'map', 'leaderboard', 'about', 'logs'

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/leaderboard`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setLeaderboardScores(data.leaderboard);
    } catch (err) {
      console.error("Leaderboard fetch error:", err);
    }
  };

  const fetchChallengesList = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setChallenges(data.challenges);
      }
    } catch (err) {
      console.error("Challenges fetch error:", err);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
    fetchChallengesList();
  }, [user]);

  // Intercept /admin route
  if (window.location.pathname.startsWith('/admin')) {
    return (
      <>
        <Toaster position="top-right" />
        <AdminLogin />
      </>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center font-mono text-red-500">
        INITIALIZING SECURE ENV...
      </div>
    );
  }

  if (!user || !token) {
    return (
      <>
        <Toaster position="top-right" />
        <Login />
      </>
    );
  }

  // Calculate dynamic synchronization progress percentage
  // total challenges = 21 (7 categories * 3 challenges each)
  const totalChallengesCount = challenges.length || 21;
  const solvedChallengesCount = challenges.filter(c => c.isSolved).length;
  const syncPercentage = Math.round((solvedChallengesCount / totalChallengesCount) * 100);

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex font-mono selection:bg-red-500 selection:text-black">
      <Toaster position="top-right" />

      {/* ========================================================
          LEFT SIDEBAR: TERM_OS
          ======================================================== */}
      <aside className="w-64 bg-zinc-950 border-r border-zinc-900 flex flex-col justify-between p-6 z-20">
        <div className="space-y-8">
          <div>
            <h1 className="text-xl font-bold tracking-widest text-red-500 font-mono">
              TERM_OS
            </h1>
            <span className="text-[10px] text-zinc-600 block mt-1">v4.8.2-STABLE</span>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => { setActiveTab('map'); fetchChallengesList(); }}
              className={`w-full text-left px-4 py-3 rounded text-xs font-bold transition-all uppercase tracking-wider flex items-center gap-3 ${
                activeTab === 'map'
                  ? 'bg-red-600/10 text-red-500 border-l-2 border-red-500 font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" /> SYSTEM_MAP
            </button>

            <button
              onClick={() => setActiveTab('logs')}
              className={`w-full text-left px-4 py-3 rounded text-xs font-bold transition-all uppercase tracking-wider flex items-center gap-3 ${
                activeTab === 'logs'
                  ? 'bg-red-600/10 text-red-500 border-l-2 border-red-500 font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Terminal className="w-4 h-4" /> SYSTEM_LOGS
            </button>

            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`w-full text-left px-4 py-3 rounded text-xs font-bold transition-all uppercase tracking-wider flex items-center gap-3 ${
                activeTab === 'leaderboard'
                  ? 'bg-red-600/10 text-red-500 border-l-2 border-red-500 font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4" /> LEADERBOARD
            </button>

            <button
              onClick={() => setActiveTab('about')}
              className={`w-full text-left px-4 py-3 rounded text-xs font-bold transition-all uppercase tracking-wider flex items-center gap-3 ${
                activeTab === 'about'
                  ? 'bg-red-600/10 text-red-500 border-l-2 border-red-500 font-extrabold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Info className="w-4 h-4" /> ABOUT
            </button>
          </nav>
        </div>

        <div className="space-y-4 pt-6 border-t border-zinc-900">
          <div className="text-[10px] text-red-500/80 leading-relaxed space-y-1">
            <p>&gt; WARNING: DESYNCHRONIZATION</p>
            <p className="animate-pulse">IMMINENT</p>
          </div>
          <div className="text-[9px] text-zinc-600 uppercase tracking-widest">
            <p>&gt; SYSTEM STATUS: STABLE</p>
            <p className="mt-1">&gt; ACTIVE LOG: {user.username}</p>
          </div>
          <button
            onClick={logout}
            className="w-full py-2 bg-zinc-900 border border-zinc-800 hover:border-red-500/40 text-[10px] text-zinc-400 hover:text-red-500 transition rounded flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" /> DISCONNECT
          </button>
        </div>
      </aside>

      {/* ========================================================
          MAIN WORKSPACE CONTAINER
          ======================================================== */}
      <div className="flex-1 flex flex-col min-h-screen">
        
        {/* Top Header metrics block */}
        <header className="bg-zinc-950 border-b border-zinc-900 py-6 px-8 flex items-center justify-between z-10">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 tracking-widest leading-none block">
              SYNCHRONIZATION <span className="text-red-500">---------- {syncPercentage}%</span>
            </span>
          </div>

          <div>
            <h2 className="text-sm font-bold tracking-widest text-red-500 uppercase">
              ANIMUS(CRACK_1.2.1)
            </h2>
          </div>

          <div className="flex items-center gap-1.5 opacity-60">
            <div className="w-1.5 h-3 bg-red-500"></div>
            <div className="w-1.5 h-4 bg-red-500"></div>
            <div className="w-1.5 h-5 bg-red-500"></div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-8 bg-zinc-950/20 relative">
          
          {activeTab === 'map' && (
            <MapScreen onUpdateLeaderboard={() => { fetchLeaderboard(); fetchChallengesList(); }} />
          )}

          {activeTab === 'logs' && (
            <div className="bg-zinc-900/40 border border-zinc-800 rounded p-8 max-w-4xl">
              <h2 className="text-lg font-bold text-red-500 mb-4 uppercase tracking-widest">SYSTEM DATA LOGS</h2>
              <div className="space-y-3 text-xs text-zinc-400 leading-relaxed font-mono">
                <p>&gt; Connection established from team authorization token.</p>
                <p>&gt; Category classification assigned: <span className="text-red-500 font-bold">{user.category}</span></p>
                <p>&gt; System cores: 4/4 operational.</p>
                <p>&gt; Telemetry sync rate steady at {syncPercentage}%.</p>
              </div>
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <Leaderboard scores={leaderboardScores} />
          )}

          {activeTab === 'about' && (
            <div className="bg-zinc-900/40 border border-zinc-800 rounded p-8 max-w-4xl space-y-4">
              <h2 className="text-lg font-bold text-red-500 uppercase tracking-widest">PROJECT_ANIMUS</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                The Animus is a virtual reality machine developed by Abstergo Industries. It allows the user to read their genetic memory and project it in three dimensions.
              </p>
              <p className="text-xs text-zinc-500">
                Authorized use only. Violation of security protocols triggers local system wipe.
              </p>
            </div>
          )}

        </main>

        <footer className="border-t border-zinc-900 py-4 px-8 flex justify-between items-center text-[10px] text-zinc-600 uppercase tracking-widest bg-zinc-950">
          <span>* abstergo industries // project_animus</span>
          <span>SYSTEM_STATUS: SECURE</span>
        </footer>
      </div>
    </div>
  );
}
