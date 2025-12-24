import React, { useState, useEffect, useRef } from 'react';

interface EdgeAnalyticsPuzzleProps {
  onComplete: () => void;
}

const EdgeAnalyticsPuzzle: React.FC<EdgeAnalyticsPuzzleProps> = ({ onComplete }) => {
  // User adjustable parameters
  const [threshold, setThreshold] = useState('55');
  const [alpha, setAlpha] = useState(0.5); // Smoothing factor
  const [persistence, setPersistence] = useState(10); // Required consecutive samples
  
  // Simulation state
  const [rawVal, setRawVal] = useState(30.0);
  const [filteredVal, setFilteredVal] = useState(30.0);
  const [streak, setStreak] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'FILTERING' | 'ALARM'>('IDLE');
  const [history, setHistory] = useState<{raw: number, filtered: number}[]>([]);

  const prevFilteredRef = useRef(30.0);

  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Generate Noisy Signal
      // Periodic trend + massive random jitter
      const time = Date.now() / 1500;
      const trend = Math.sin(time) * 20 + 40; 
      const jitter = (Math.random() - 0.5) * 15; // Random spikes
      const currentRaw = parseFloat((trend + jitter).toFixed(2));

      // 2. Apply Low-Pass Filter (EMA: Y = αX + (1-α)Y_prev)
      const currentFiltered = (alpha * currentRaw) + ((1 - alpha) * prevFilteredRef.current);
      prevFilteredRef.current = currentFiltered;

      setRawVal(currentRaw);
      setFilteredVal(currentFiltered);

      // 3. Update History for Graph
      setHistory(prev => [...prev, { raw: currentRaw, filtered: currentFiltered }].slice(-50));

      // 4. Logic Loop
      if (status === 'FILTERING') {
        const t = parseFloat(threshold);
        if (currentFiltered > t) {
          setStreak(s => s + 1);
        } else {
          setStreak(0);
        }
      } else {
        setStreak(0);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [status, alpha, threshold]);

  useEffect(() => {
    if (streak >= persistence && !isSuccess) {
      setStatus('ALARM');
      setIsSuccess(true);
      setTimeout(onComplete, 3000);
    }
  }, [streak, persistence, isSuccess]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-red-600 text-white py-4 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-ping" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
             CRITICAL ANOMALY DETECTED. SYSTEM THROTTLED.
          </div>
        )}

        <div className="mb-6 flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter text-blue-500">Level 9: Edge Anomaly Engine</h2>
            <p className="text-slate-400 text-xs italic max-w-xl">
              The raw sensor feed is corrupted by EMI. Implement a <span className="text-blue-400 font-bold">Low-Pass Filter</span> and a <span className="text-blue-400 font-bold">Persistence Window</span> to detect when the actual temperature exceeds <span className="text-red-500 font-bold">55°C</span> for at least <span className="text-white font-bold">10 cycles</span>.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Detection Streak</div>
             <div className={`text-3xl font-mono font-black ${streak > 0 ? 'text-orange-500' : 'text-slate-700'}`}>
               {streak} / {persistence}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Visualizer */}
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden relative aspect-[16/9] shadow-inner">
             <div className="absolute inset-0 flex items-end px-4 pb-4 gap-1">
                {history.map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col justify-end items-center h-full gap-[2px]">
                    <div className="w-full bg-red-500/20 rounded-t-sm" style={{ height: `${h.raw}%` }}></div>
                    <div className="w-full bg-blue-500 rounded-t-sm shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-all" style={{ height: `${h.filtered}%` }}></div>
                  </div>
                ))}
             </div>
             
             {/* Threshold Line */}
             <div 
               className="absolute left-0 right-0 border-t-2 border-dashed border-red-500/50 z-10 flex items-center px-4" 
               style={{ bottom: `${threshold}%` }}
             >
                <span className="text-[9px] font-black text-red-500 bg-black/80 px-1 -mt-4 uppercase">Limit: {threshold}°C</span>
             </div>

             <div className="absolute top-4 left-4 flex gap-4">
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500/30 rounded-sm"></div><span className="text-[10px] font-bold text-slate-500">RAW</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded-sm"></div><span className="text-[10px] font-bold text-slate-500">FILTERED (EMA)</span></div>
             </div>
          </div>

          {/* Configuration Panel */}
          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-6">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Filter Alpha (Smoothing)</span>
                      <span className="text-blue-400 font-mono">{alpha.toFixed(2)}</span>
                   </div>
                   <input 
                    type="range" min="0.01" max="0.99" step="0.01" 
                    value={alpha} onChange={(e) => setAlpha(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                   <div className="flex justify-between text-[8px] text-slate-600 mt-1 uppercase font-bold">
                      <span>Heavy Lag</span>
                      <span>Noisy/Raw</span>
                   </div>
                </div>

                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Persistence (Window)</span>
                      <span className="text-blue-400 font-mono">{persistence} samples</span>
                   </div>
                   <input 
                    type="range" min="1" max="25" step="1" 
                    value={persistence} onChange={(e) => setPersistence(parseInt(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>

                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Alarm Threshold</span>
                      <span className="text-red-400 font-mono">{threshold}°C</span>
                   </div>
                   <input 
                    type="range" min="40" max="70" step="1" 
                    value={threshold} onChange={(e) => setThreshold(e.target.value)}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                   />
                </div>
             </div>

             <div className="pt-6 border-t border-slate-800 space-y-4">
                <button 
                  onClick={() => setStatus(status === 'IDLE' ? 'FILTERING' : 'IDLE')}
                  disabled={isSuccess}
                  className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-xl
                    ${status === 'FILTERING' ? 'bg-orange-600 text-white animate-pulse' : isSuccess ? 'bg-red-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'}
                  `}
                >
                  {status === 'FILTERING' ? 'Processing Stream...' : isSuccess ? 'Anomaly Confirmed' : 'Activate Analytics'}
                </button>
             </div>

             <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800 font-mono text-[9px] text-slate-500 leading-relaxed">
               <div className="text-slate-300 font-bold mb-1 uppercase tracking-widest">DSP Firmware v2.1</div>
               Y[n] = α * X[n] + (1 - α) * Y[n-1]
               <br/>
               IF (Y[n] &gt; T) for {persistence} ticks THEN ALARM
             </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
            <div className="space-y-2">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Engineering Hint: Smoothing</h4>
                <p className="text-[10px] text-slate-500 leading-relaxed italic">
                  "If α is too high, the blue line follows the red jitter too closely, causing the streak to reset constantly. Lower α to smooth the signal, but beware: too low and you'll never react in time."
                </p>
            </div>
            <div className="space-y-2">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Engineering Hint: Windowing</h4>
                <p className="text-[10px] text-slate-500 leading-relaxed italic">
                  "Persistence ensures that a single noisy spike doesn't trigger a false alarm. In mission-critical IoT, we need to be absolutely sure the trend is real."
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default EdgeAnalyticsPuzzle;