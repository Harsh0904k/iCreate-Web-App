import React, { useState, useEffect } from 'react';
import { Player, GameLevel, LeaderboardEntry } from '../types';
import { ClubLogo } from './WelcomeScreen';
import Leaderboard from './Leaderboard';

interface HeaderProps {
  player: Player;
  gameStartTime: number | null;
  onQuit: () => void;
  onLevelJump: (level: GameLevel) => void;
  leaderboardEntries: LeaderboardEntry[];
}

const Header: React.FC<HeaderProps> = ({ player, gameStartTime, onQuit, onLevelJump, leaderboardEntries }) => {
  const [elapsed, setElapsed] = useState(0);
  const [showRankings, setShowRankings] = useState(false);

  useEffect(() => {
    if (!gameStartTime || player.currentLevel === GameLevel.COMPLETE) return;

    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - gameStartTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStartTime, player.currentLevel]);

  // Back button synchronization for rankings modal
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      // If modal was open and user pressed back, close it
      if (showRankings) {
        setShowRankings(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [showRankings]);

  const toggleRankings = (open: boolean) => {
    if (open) {
      // Push a new state so back button closes the modal
      window.history.pushState({ ...window.history.state, modal: 'rankings' }, "");
      setShowRankings(true);
    } else {
      // Close modal. App.tsx will handle view transitions.
      // If we are closing manually via button, we just set state.
      setShowRankings(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const levels = [
    { name: 'Cipher', mobile: '0', value: GameLevel.CIPHER },
    { name: 'C++ I', mobile: '1', value: GameLevel.CPP_CODING },
    { name: 'C++ II', mobile: '2', value: GameLevel.CPP_CODING_ADVANCED },
    { name: 'Fusion', mobile: '3', value: GameLevel.CPP_BINARY_FUSION },
    { name: 'IoT', mobile: '4', value: GameLevel.IOT_CONNECT },
    { name: 'Tut', mobile: '5', value: GameLevel.TUTORIAL },
    { name: 'Circ I', mobile: '6', value: GameLevel.SERIES },
    { name: 'Circ II', mobile: '7', value: GameLevel.PARALLEL },
    { name: 'Logic', mobile: '8', value: GameLevel.LOGIC_GATES },
    { name: 'Sync', mobile: '9', value: GameLevel.SIGNAL_SYNC },
    { name: 'Grid', mobile: '10', value: GameLevel.GRID_OPERATOR },
  ];

  const isAdmin = player.type === 'admin';

  return (
    <>
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-lg">
        <div className="container mx-auto px-4 py-3 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <ClubLogo size="sm" />
              <div>
                <h1 className="text-white font-bold text-xs uppercase tracking-widest leading-none">InnoQuest</h1>
                <div className="text-blue-500 text-[10px] font-mono font-bold uppercase mt-0.5">
                  {player.currentLevel === GameLevel.COMPLETE ? 'Mission Complete' : `Active Level: ${player.currentLevel < 10 ? '0' : ''}${player.currentLevel}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-6">
              <button 
                onClick={() => toggleRankings(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 border border-blue-400 px-4 py-1.5 rounded-lg transition-all shadow-[0_0_15px_rgba(37,99,235,0.6)] animate-pulse"
              >
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Rankings</span>
              </button>

              <div className="text-right">
                <div className="text-slate-500 text-[9px] uppercase font-bold tracking-widest mb-1">Time</div>
                <div className="text-blue-400 font-mono font-bold text-sm sm:text-lg leading-none">{formatTime(elapsed)}</div>
              </div>
              
              <div className="h-8 w-px bg-slate-800"></div>

              <div className="hidden sm:block text-right">
                <div className="text-slate-500 text-[9px] uppercase font-bold tracking-widest mb-1">Agent</div>
                <div className="text-slate-200 font-semibold text-xs leading-none">{player.username}</div>
              </div>

              <button 
                onClick={onQuit}
                className="text-slate-500 hover:text-red-400 transition-colors p-1"
                title="Abort Mission"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {isAdmin && (
            <nav className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 overflow-x-auto no-scrollbar">
              <div className="flex-none px-2 text-[10px] text-slate-600 font-bold uppercase tracking-wider hidden sm:block">Admin Override: Level Skip</div>
              <div className="flex flex-1 justify-around sm:justify-start gap-1">
                {levels.map((lvl) => (
                  <button
                    key={lvl.value}
                    onClick={() => onLevelJump(lvl.value)}
                    className={`px-3 py-1.5 text-[10px] font-bold rounded-md uppercase transition-all whitespace-nowrap flex-1 sm:flex-none text-center ${
                      player.currentLevel === lvl.value 
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40' 
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <span className="sm:hidden">{lvl.mobile}</span>
                    <span className="hidden sm:inline">{lvl.name}</span>
                  </button>
                ))}
              </div>
            </nav>
          )}
        </div>
        
        <div className="w-full h-0.5 bg-slate-800 overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all duration-700 ease-out shadow-[0_0_8px_rgba(59,130,246,0.6)]" 
            style={{ width: `${Math.min(100, (player.currentLevel / 11) * 100)}%` }}
          ></div>
        </div>
      </header>

      {/* Rankings Overlay */}
      {showRankings && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[100] flex items-center justify-center p-4 sm:p-10 animate-in fade-in duration-300">
           <div className="w-full max-w-2xl relative">
              <button 
                onClick={() => toggleRankings(false)}
                className="absolute -top-12 right-0 text-slate-400 hover:text-white flex items-center gap-2 font-black uppercase text-[10px] tracking-widest"
              >
                Close Terminal <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
              <Leaderboard entries={leaderboardEntries} currentUsername={player.username} />
           </div>
        </div>
      )}
    </>
  );
};

export default Header;