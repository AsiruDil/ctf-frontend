import React from 'react';
import { Trophy, Users } from 'lucide-react';

export default function Leaderboard({ scores }) {
  return (
    <div className="bg-zinc-950 border border-zinc-900 rounded-lg p-8 shadow-lg font-mono">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-red-500" />
        <h2 className="text-xl font-bold text-white tracking-widest uppercase">INITIATE LEADERBOARD</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-zinc-900 text-[10px] text-zinc-500 uppercase tracking-widest">
              <th className="pb-3 pl-4">Rank</th>
              <th className="pb-3">Initiate ID (Alias)</th>
              <th className="pb-3">Clearance Category</th>
              <th className="pb-3 text-center font-bold text-red-500">Solved Files</th>
              <th className="pb-3 text-right pr-4">Sync Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {scores.map((team, index) => (
              <tr key={index} className="hover:bg-zinc-900/40 transition-all">
                <td className="py-4 pl-4 text-sm font-bold text-zinc-400">
                  {index === 0 && <span className="text-red-500">001</span>}
                  {index === 1 && <span className="text-zinc-400">002</span>}
                  {index === 2 && <span className="text-zinc-500">003</span>}
                  {index > 2 && `${String(index + 1).padStart(3, '0')}`}
                </td>
                <td className="py-4 text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-red-500/60" />
                  {team.username}
                </td>
                <td className="py-4 text-sm">
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                    team.category === 'Employees' ? 'bg-red-950 text-red-500 border border-red-900/30' :
                    'bg-zinc-900 text-zinc-400 border border-zinc-800'
                  }`}>
                    {team.category}
                  </span>
                </td>
                <td className="py-4 text-sm text-center text-zinc-300">{team.solves}</td>
                <td className="py-4 text-sm text-right pr-4 font-bold text-red-500">
                  {team.score.toLocaleString()}
                </td>
              </tr>
            ))}

            {scores.length === 0 && (
              <tr>
                <td colSpan="5" className="py-8 text-center text-zinc-600 text-sm">
                  NO ACTIVE INITIATE RECORDS FOUND.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
