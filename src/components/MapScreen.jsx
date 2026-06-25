import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Compass, Shield, Key, HelpCircle, Lock, Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import ChallengeModal from './ChallengeModal';

export default function MapScreen({ onUpdateLeaderboard }) {
  const { user, token, logout, setUser } = useAuth();
  const [challenges, setChallenges] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [loading, setLoading] = useState(false);
  const [gameState, setGameState] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState('00:00:00');
  const [showVictory, setShowVictory] = useState(false);
  const [showDefeat, setShowDefeat] = useState(false);

  // Keep track of sectors we already know are unlocked to alert when new ones unlock
  const [previouslyUnlockedSectors, setPreviouslyUnlockedSectors] = useState([]);

  // 7 Categories Configs
  const categoriesList = ["Bloodline", "Archive", "Cipher", "Relic", "Desync", "Fragment", "Vision"];

  const getRadialCoordinates = (index, radiusX = 28, radiusY = 28) => {
    const angle = (index * 2 * Math.PI) / 7 - Math.PI / 2; // Start from top (-90 degrees)
    const x = 50 + radiusX * Math.cos(angle);
    const y = 50 + radiusY * Math.sin(angle);
    return { x, y, angle };
  };

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges`, {
        headers: { 'Authorization': `Bearer ${token}` },
        cache: 'no-store'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      
      setChallenges(data.challenges);

      // Check if any sector just became unlocked that was locked before
      const currentUnlocked = categoriesList.filter(cat => {
        const sectorChallenges = data.challenges.filter(c => c.category === cat);
        if (sectorChallenges.length === 0) return true; // Default fallback
        return sectorChallenges.every(c => !c.isLocked);
      });

      if (previouslyUnlockedSectors.length > 0) {
        currentUnlocked.forEach(sec => {
          if (!previouslyUnlockedSectors.includes(sec)) {
            toast.success(`🔓 ACCESS GRANTED: SECTOR '${sec.toUpperCase()}' UNLOCKED!`, {
              duration: 6000,
              icon: '🔓'
            });
          }
        });
      }
      setPreviouslyUnlockedSectors(currentUnlocked);
    } catch (err) {
      toast.error(err.message || 'Failed to retrieve challenges.');
    } finally {
      setLoading(false);
    }
  };

  const fetchGameState = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/game-state`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setGameState(data);
    } catch(err) {}
  };

  React.useEffect(() => {
    fetchChallenges();
    fetchGameState();
    const interval = setInterval(fetchGameState, 30000); // Check state every 30s
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    if (!gameState) return;
    if (!gameState.isStarted || !gameState.startTime) {
      setTimeRemaining('00:00:00');
      return;
    }

    const interval = setInterval(() => {
      const start = new Date(gameState.startTime).getTime();
      const end = start + (gameState.durationMinutes * 60 * 1000);
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeRemaining('00:00:00');
        clearInterval(interval);
        
        // Timer ended!
        const totalChallengesCount = challenges.length || 21;
        const solvedCount = challenges.filter(c => c.isSolved).length;
        if (solvedCount < totalChallengesCount || (gameState.teamRank && gameState.teamRank > 15)) {
          setShowDefeat(true);
        }
      } else {
        const h = Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, '0');
        const m = Math.floor((diff / 1000 / 60) % 60).toString().padStart(2, '0');
        const s = Math.floor((diff / 1000) % 60).toString().padStart(2, '0');
        setTimeRemaining(`${h}:${m}:${s}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, challenges]);

  React.useEffect(() => {
    if (challenges.length > 0 && gameState?.isStarted) {
      const totalChallengesCount = challenges.length;
      const solvedCount = challenges.filter(c => c.isSolved).length;
      if (solvedCount === totalChallengesCount) {
        if (gameState.teamRank && gameState.teamRank <= 15) {
          setShowVictory(true);
        } else if (gameState.teamRank && gameState.teamRank > 15) {
          setShowDefeat(true);
        }
      }
    }
  }, [challenges, gameState]);

  const handleSolveUpdate = (challengeId, earnedPoints, newTotalScore) => {
    setChallenges(prev => prev.map(c => {
      if (c.id === challengeId) return { ...c, isSolved: true, solvesCount: c.solvesCount + 1 };
      return c;
    }));
    const updatedUser = { ...user, score: newTotalScore, solvedChallenges: [...user.solvedChallenges, challengeId] };
    localStorage.setItem('ctf_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    onUpdateLeaderboard();
    
    // Re-fetch challenges to evaluate unlock sequencing changes and display toasts
    setTimeout(() => {
      fetchChallenges();
    }, 500);
  };

  const getChallengeNode = (categoryName, difficulty) => {
    const found = challenges.find(c => c.category === categoryName && c.difficulty === difficulty);
    if (!found) {
      return {
        id: `${categoryName}-${difficulty}`,
        title: `Secret_files (${difficulty})`,
        points: difficulty === 'Easy' ? 100 : difficulty === 'Medium' ? 200 : 350,
        difficulty,
        isPlaceholder: true,
        category: categoryName,
        hints: [{ cost: 15 }, { cost: 25 }, { cost: 35 }],
        isLocked: false
      };
    }
    return found;
  };

  const handleSectorClick = (sectorName) => {
    if (!gameState?.isStarted) {
      toast.error("Game has not started yet. Please wait.", { icon: '⏳' });
      return;
    }
    // Check if sector challenges are locked (Bloodline index is 0, so it's always unlocked)
    const isLocked = sectorName !== "Bloodline" && 
                     challenges.length > 0 && 
                     challenges.filter(c => c.category === sectorName).some(c => c.isLocked);

    if (isLocked) {
      const idx = categoriesList.indexOf(sectorName);
      const prevSector = categoriesList[idx - 1] || "the preceding sector";
      toast.error(`Access Denied: Complete ${prevSector} (Easy & Medium OR Hard) to unlock ${sectorName}!`, {
        icon: '🔒'
      });
      return;
    }

    
    const defaultNode = getChallengeNode(sectorName, "Easy");
    setSelectedChallenge(defaultNode);
  };

  return (
    <div className="relative w-full h-[78vh] bg-zinc-950/40 rounded border border-zinc-900/60 overflow-hidden flex flex-col justify-between select-none">
      
      {/* Background triangular watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none z-0">
        <svg width="600" height="600" viewBox="0 0 100 100" fill="none">
          <path d="M50 10 L90 85 L10 85 Z" stroke="#ef4444" strokeWidth="1.5" />
          <path d="M50 35 L73 78 L27 78 Z" stroke="#ef4444" strokeWidth="1" />
        </svg>
      </div>

      {/* SVG Canvas for curves and main line */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Main Horizontal White Line */}
          <line
            x1="12%"
            y1="50%"
            x2="88%"
            y2="50%"
            stroke="white"
            strokeWidth="4"
            opacity="0.8"
            filter="drop-shadow(0 0 8px rgba(255,255,255,0.4))"
          />

          {/* Main Red Sector Connections linking Map to Apple (50% 50%) to 7 radial Sector Nodes */}
          {categoriesList.map((category, index) => {
            const coords = getRadialCoordinates(index);
            return (
              <path
                key={category}
                d={`M 50% 50% Q ${50 + (coords.x - 50) * 0.5}% ${50 + (coords.y - 50) * 0.5}%, ${coords.x}% ${coords.y}%`}
                stroke="#ef4444"
                strokeWidth="2"
                fill="none"
                opacity="0.75"
              />
            );
          })}
        </svg>
      </div>

      {/* Interactive node elements absolute positioned */}
      <div className="relative w-full h-full z-10">

        {/* Timer Node */}
        <div className="absolute top-4 right-4 z-40 bg-zinc-950 border border-red-500 rounded p-3 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest text-center mb-1">Time Remaining</p>
          <p className="text-xl font-bold font-mono text-red-500 animate-pulse">{timeRemaining}</p>
        </div>

        {/* Left Side Node: Steal_&_Crack (Init) */}
        <div className="absolute top-[50%] left-[12%] -translate-x-1/2 -translate-y-1/2 z-30">
          <div className="bg-zinc-950 border border-red-500 rounded-xl px-4 py-3 flex items-center gap-2 shadow-[0_0_20px_rgba(239,68,68,0.2)] ring-[10px] ring-zinc-950">
            <span className="text-sm">🌐</span>
            <div className="font-mono text-center">
              <p className="text-[10px] text-white font-bold leading-tight uppercase">Steal_&_Crack</p>
              <p className="text-[9px] text-zinc-500 font-bold leading-tight">(Init)</p>
            </div>
          </div>
        </div>

        {/* Right Side Node: APPLE (Locked) */}
        <div className="absolute top-[50%] right-[12%] translate-x-1/2 -translate-y-1/2 z-30">
          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl px-5 py-3 flex items-center gap-2 text-zinc-500 shadow-xl ring-[10px] ring-zinc-950">
            <span className="text-sm">🔒</span>
            <div className="font-mono text-center">
              <p className="text-[10px] font-bold leading-tight uppercase tracking-wider">APPLE</p>
            </div>
          </div>
        </div>

        {/* Map to Apple center hub */}
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center z-30">
          <div className="w-24 h-24 bg-zinc-950 border border-red-500/50 rounded-full flex flex-col items-center justify-center p-2 shadow-[0_0_20px_rgba(239,68,68,0.3)] ring-[10px] ring-zinc-950">
            <span className="text-2xl mb-1">🍎</span>
            <span className="text-[10px] font-mono text-center text-white font-bold leading-tight">Map to<br/>Apple</span>
            <span className="text-xs font-mono font-bold text-red-500 mt-1">
              {challenges.length > 0 ? Math.round(((user?.solvedChallenges?.length || 0) / challenges.length) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* ========================================================
            7 DYNAMIC SECTORS POSITIONED RADIALLY
            ======================================================== */}
        {categoriesList.map((category, index) => {
          const coords = getRadialCoordinates(index);
          
          // Sector is locked if any of its challenges inside returned state are locked
          const sectorChallenges = challenges.filter(c => c.category === category);
          const isLocked = sectorChallenges.length > 0 && sectorChallenges.some(c => c.isLocked);
          
          return (
            <div
              key={category}
              style={{
                position: 'absolute',
                left: `${coords.x}%`,
                top: `${coords.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="z-30 flex flex-col items-center"
            >
              <button
                onClick={() => handleSectorClick(category)}
                className={`px-4 py-2 bg-zinc-900 border rounded flex items-center gap-2 text-xs font-mono font-bold hover:border-red-500 hover:text-white transition-all shadow-md ring-[10px] ring-zinc-950 ${
                  isLocked ? 'border-zinc-800/80 text-zinc-600 cursor-not-allowed' : 'border-red-500/40 text-white'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-3.5 h-3.5 text-zinc-600" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                )}
                {category}
              </button>
            </div>
          );
        })}

      </div>

      {showVictory && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 border border-emerald-500 p-8 rounded shadow-[0_0_50px_rgba(16,185,129,0.3)] max-w-lg w-full text-center">
            <h2 className="text-3xl font-bold text-emerald-500 uppercase tracking-widest mb-4">You found extract location</h2>
            <p className="text-sm text-zinc-400 mb-6 font-mono leading-relaxed">
              Target coordinates secured. Extract Point:<br/><br/>
              <span className="text-emerald-400 font-bold text-lg">University of Ruhuna, Sri Lanka</span><br/><br/>
              Your team ranked #{gameState?.teamRank || 'Top 15'}. Proceed to extract immediately.
            </p>
            <button onClick={() => setShowVictory(false)} className="bg-emerald-600 hover:bg-emerald-500 text-black font-bold uppercase tracking-widest px-8 py-3 rounded">
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {showDefeat && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 border border-red-500 p-8 rounded shadow-[0_0_50px_rgba(239,68,68,0.3)] max-w-lg w-full text-center">
            <h2 className="text-3xl font-bold text-red-500 uppercase tracking-widest mb-4">You found by Templars</h2>
            <p className="text-sm text-red-400 mb-6 font-mono leading-relaxed">
              YOU LOOSE.<br/><br/>
              The Templars have intercepted your signal. You have been compromised.
            </p>
            <button onClick={() => setShowDefeat(false)} className="bg-red-600 hover:bg-red-500 text-black font-bold uppercase tracking-widest px-8 py-3 rounded">
              Close
            </button>
          </div>
        </div>
      )}

      {selectedChallenge && (
        <ChallengeModal
          challenge={selectedChallenge}
          token={token}
          onClose={() => setSelectedChallenge(null)}
          onSolveUpdate={handleSolveUpdate}
        />
      )}
    </div>
  );
}
