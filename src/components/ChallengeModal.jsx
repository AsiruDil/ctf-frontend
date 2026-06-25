import React, { useState } from 'react';
import { HelpCircle, AlertTriangle, Send, CheckCircle2, Lock, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ChallengeModal({ challenge, token, onClose, onSolveUpdate }) {
  const [flagInput, setFlagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unlockedHints, setUnlockedHints] = useState(challenge.hints || []);

  // Dropdown options selection state (Easy, Medium, Hard)
  const [difficultySelect, setDifficultySelect] = useState(challenge.difficulty);
  const [activeChallenge, setActiveChallenge] = useState(challenge);

  const fetchChallengeByDifficulty = async (difficulty) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      // Find challenge matching the same category, but different selected difficulty
      const found = data.challenges.find(c => c.category === challenge.category && c.difficulty === difficulty);
      if (found) {
        if (found.isLocked) {
          toast.error("This target difficulty is locked for your team!");
          return;
        }
        setActiveChallenge(found);
        setUnlockedHints(found.hints || []);
        setFlagInput('');
      } else {
        toast.error("Selected challenge difficulty offline.");
      }
    } catch (err) {
      toast.error("Failed to load difficulty selection");
    }
  };

  const handleDifficultyChange = (e) => {
    const diff = e.target.value;
    setDifficultySelect(diff);
    fetchChallengeByDifficulty(diff);
  };

  const handleUnlockHint = async (hintIndex) => {
    const hint = unlockedHints[hintIndex];
    if (hint.unlocked) return;

    const confirmUnlock = window.confirm(`Accessing Intel will reduce synchronization by ${hint.cost} points. Proceed?`);
    if (!confirmUnlock) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges/${activeChallenge.id}/hint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ hintIndex })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      const updatedHints = [...unlockedHints];
      updatedHints[hintIndex] = { ...updatedHints[hintIndex], unlocked: true, text: data.hintText };
      setUnlockedHints(updatedHints);
      toast.success('Intel Decrypted!');
    } catch (err) {
      toast.error(err.message || 'Intel decryption failed');
    }
  };

  const handleSubmitFlag = async (e) => {
    e.preventDefault();
    if (!flagInput.trim()) {
      toast.error('Flag parameter is required.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/challenges/${activeChallenge.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ flag: flagInput })
      });
      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        throw new Error(data.error || 'Decryption sequence failed');
      }

      if (data.correct) {
        toast.success(`Decryption Successful! Solved: +${data.earnedPoints} sync points.`, { duration: 5000 });
        onSolveUpdate(activeChallenge.id, data.earnedPoints, data.newTotalScore);
        onClose();
      }
    } catch (err) {
      setLoading(false);
      toast.error(err.message || 'Invalid Decryption Key.');
    }
  };

  const basePoints = activeChallenge.points;
  let solveBonusMultiplier = 1.0;
  if (activeChallenge.solvesCount === 1) {
    solveBonusMultiplier = 0.85;
  } else if (activeChallenge.solvesCount === 2) {
    solveBonusMultiplier = 0.70;
  } else if (activeChallenge.solvesCount >= 3) {
    solveBonusMultiplier = 0.60;
  }

  const penalty = unlockedHints.reduce((acc, h) => acc + (h.unlocked ? h.cost : 0), 0);
  const potentialScore = Math.max(10, Math.round((basePoints * solveBonusMultiplier) - penalty));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
      <div className="w-full max-w-5xl bg-zinc-950 border border-red-600/30 rounded-lg overflow-hidden shadow-[0_0_50px_rgba(239,68,68,0.15)] flex flex-col md:flex-row h-[85vh]">
        
        {/* Left Side: Challenge Info, Difficulty selection menu dropdown */}
        <div className="flex-1 p-8 flex flex-col justify-between border-r border-zinc-800/80 bg-zinc-900/30 overflow-y-auto">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-mono tracking-widest text-red-500 font-bold">
                {activeChallenge.category}
              </span>
              
              {/* DIFFICULTY SELECTION MENU */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 font-mono">Select Target:</span>
                <select
                  value={difficultySelect}
                  onChange={handleDifficultyChange}
                  className="bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 px-2 py-1 rounded focus:outline-none focus:border-red-500"
                >
                  <option value="Easy">Easy Challenge</option>
                  <option value="Medium">Medium Challenge</option>
                  <option value="Hard">Hard Challenge</option>
                </select>
              </div>
            </div>

            <h2 className="text-2xl font-bold font-mono text-white uppercase tracking-wider">
              {activeChallenge.title}
            </h2>

            {/* Simulated Challenge Asset Frame */}
            {activeChallenge.decryptionAsset ? (
              <div className="aspect-video bg-zinc-950 rounded border border-red-500/50 flex items-center justify-center overflow-hidden relative group p-2">
                {activeChallenge.decryptionAsset.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                  <img src={activeChallenge.decryptionAsset} alt="Decryption Asset" className="w-full h-full object-contain" />
                ) : (
                  <a href={activeChallenge.decryptionAsset} target="_blank" rel="noreferrer" className="text-red-500 hover:underline font-mono text-xs break-all px-4 text-center">
                    {activeChallenge.decryptionAsset}
                  </a>
                )}
                <div className="absolute top-2 right-2 bg-black/80 px-2 py-1 rounded text-[9px] text-red-500 font-mono border border-red-500/30">ASSET_LOADED</div>
              </div>
            ) : (
              <div className="aspect-video bg-zinc-950 rounded border border-zinc-800 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-12 h-12 rounded-full border border-red-500/30 flex items-center justify-center mb-3 animate-pulse">
                  <span className="text-red-500 font-mono text-sm font-bold">&lt;/&gt;</span>
                </div>
                <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
                  Decryption Asset [Difficulty: {activeChallenge.difficulty}]
                </p>
                <span className="text-[10px] text-zinc-600 font-mono mt-1">ID: {activeChallenge.id}</span>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs uppercase font-mono text-zinc-400 tracking-wider">Intercepted Signal</span>
              <div className="bg-zinc-950/80 p-4 rounded border border-zinc-900 flex flex-col gap-3">
                <p className="text-sm font-mono text-zinc-300 leading-relaxed">
                  {activeChallenge.description}
                </p>
                {activeChallenge.interceptedSignal && (
                  <div className="mt-2 pt-3 border-t border-red-500/30 text-red-400/90 font-mono text-xs whitespace-pre-wrap">
                    {activeChallenge.interceptedSignal}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 text-[10px] font-mono text-zinc-600 uppercase tracking-widest border-t border-zinc-900">
            * abstergo industries // project_animus
          </div>
        </div>

        {/* Right Side: Inputs, Brotherhood sidebar, and Flag decryption */}
        <div className="w-full md:w-[400px] p-8 flex flex-col justify-between bg-zinc-950/90 overflow-y-auto relative">
          
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-zinc-500 hover:text-red-500 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="space-y-8 mt-4">
            <div>
              <span className="text-[10px] uppercase font-mono text-zinc-500 block tracking-widest">Memory sequence</span>
              <h3 className="text-lg font-bold font-mono text-white">MEMORY_SEQ // 01</h3>
            </div>

            {/* Brotherhood helper warning */}
            <div className="border border-red-500/20 bg-red-950/10 p-4 rounded-lg space-y-2">
              <span className="text-xs font-bold font-mono text-red-500 uppercase tracking-wider block">
                BROTHERHOOD_HELP(HINTS)
              </span>
              <p className="text-[10px] text-zinc-400 font-mono leading-relaxed">
                &gt; Once you enlist the aid of the Brotherhood, your synchronization bar will decrease.<br />
                &gt; After calling the brotherhood, you will lose point capacity per hint accessed.
              </p>
            </div>

            {/* Hints display list */}
            <div className="space-y-3">
              {unlockedHints.map((h, i) => (
                <div key={i} className="bg-zinc-900/60 p-3 rounded border border-zinc-800 flex justify-between items-center">
                  <div className="flex-1 mr-3">
                    <span className="block text-[9px] font-mono text-zinc-500 uppercase">Intel {i+1}</span>
                    <p className="text-xs font-mono text-zinc-300">
                      {h.unlocked ? h.text : "Encrypted Intel"}
                    </p>
                  </div>
                  {!h.unlocked && (
                    <button
                      onClick={() => handleUnlockHint(i)}
                      className="px-3 py-1 bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/30 rounded text-[9px] font-mono uppercase transition"
                    >
                      Call (-{h.cost})
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Submit Decryption */}
            {activeChallenge.isSolved ? (
              <div className="bg-emerald-950/20 border border-emerald-500/30 text-emerald-400 p-4 rounded text-center text-xs font-mono uppercase tracking-widest">
                ✔ Signal Synchronized
              </div>
            ) : (
              <form onSubmit={handleSubmitFlag} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">
                    Enter Decryption Key (Flag)
                  </label>
                  <input
                    type="text"
                    value={flagInput}
                    onChange={(e) => setFlagInput(e.target.value)}
                    placeholder="animus{...}"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded font-mono text-white placeholder-zinc-700 focus:outline-none focus:border-red-500 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold font-mono rounded transition-colors text-xs uppercase tracking-widest shadow-[0_0_15px_rgba(239,68,68,0.2)] disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Decrypt Signal'}
                </button>
              </form>
            )}
          </div>

          <div className="border-t border-zinc-900 pt-6 mt-8 flex justify-between items-center text-xs font-mono text-zinc-500">
            <span>Potential Payout:</span>
            <span className="text-red-500 font-bold">{potentialScore} PTS</span>
          </div>

        </div>
      </div>
    </div>
  );
}
