
import React from 'react';
import { LeaderboardEntry } from '../types';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentUsername: string;
}

const Leaderboard: React.FC<LeaderboardProps> = ({ entries, currentUsername }) => {
  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Display all entries
  const displayEntries = entries;

  return (
    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      <div className="bg-slate-800/50 p-4 border-b border-slate-800 flex justify-between items-center px-8">
        <div className="flex flex-col">
          <h3 className="text-white font-black uppercase tracking-widest text-[10px]">Mission Rankings • Live Feed</h3>
          <span className="text-[7px] text-slate-500 font-bold uppercase tracking-[0.2em] mt-0.5">Active Operation Registry</span>
        </div>
        <div className="flex items-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
           <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Sync Active</span>
        </div>
      </div>
      <div className="divide-y divide-slate-800 max-h-[60vh] overflow-y-auto custom-scrollbar">
        {displayEntries.map((entry, idx) => (
          <div 
            key={idx} 
            className={`flex items-center justify-between p-5 transition-colors hover:bg-slate-800/30 ${entry.username === currentUsername ? 'bg-blue-500/10' : ''}`}
          >
            <div className="flex items-center gap-6">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs border ${
                idx === 0 ? 'bg-yellow-500 border-yellow-300 text-black shadow-[0_0_10px_rgba(234,179,8,0.5)]' : 
                idx === 1 ? 'bg-slate-300 border-white text-black' : 
                idx === 2 ? 'bg-orange-500 border-orange-300 text-white' : 
                'bg-slate-800 border-slate-700 text-slate-400'
              }`}>
                {idx + 1}
              </span>
              <div className="flex flex-col">
                <span className="text-white font-black tracking-tight text-base leading-tight uppercase">
                  {entry.displayName || entry.username}
                </span>
                <div className="flex items-center gap-2 mt-1">
                   <span className="text-[8px] bg-slate-800 text-blue-400 px-2 py-0.5 rounded border border-blue-900/50 uppercase font-black tracking-widest">Level {entry.levelReached}</span>
                   {entry.regNumber && (
                     <span className="text-[8px] bg-slate-950 text-slate-400 px-2 py-0.5 rounded border border-slate-800 font-mono tracking-tighter">{entry.regNumber}</span>
                   )}
                   {entry.username === currentUsername && (
                     <span className="text-[8px] bg-blue-600 text-white px-2 py-0.5 rounded uppercase font-black tracking-widest">Self</span>
                   )}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-blue-400 font-mono font-black text-lg">{formatTime(entry.totalTime)}<span className="text-[10px] font-normal text-slate-600 ml-1">min</span></span>
              <span className="text-slate-500 text-[8px] font-bold uppercase tracking-tighter">Verified {new Date(entry.timestamp).toLocaleTimeString()}</span>
            </div>
          </div>
        ))}
        {displayEntries.length === 0 && (
          <div className="p-20 text-center text-slate-600 italic font-medium uppercase tracking-[0.3em] text-xs">
            No active data signals found in this round.
          </div>
        )}
      </div>
      {entries.length > 0 && (
        <div className="bg-slate-950 p-4 text-center border-t border-slate-800">
           <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Showing All {displayEntries.length} Active Agents</span>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
