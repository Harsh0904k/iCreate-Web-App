import React, { useState, useEffect, useRef } from 'react';

interface GridOperatorPuzzleProps {
  onComplete: () => void;
}

const GridOperatorPuzzle: React.FC<GridOperatorPuzzleProps> = ({ onComplete }) => {
  // Game state
  const [isPlaying, setIsPlaying] = useState(false);
  const [shiftProgress, setShiftProgress] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isFailure, setIsFailure] = useState(false);
  const [outOfBoundsStartTime, setOutOfBoundsStartTime] = useState<number | null>(null);
  const [secondsToCollapse, setSecondsToCollapse] = useState(5.0);

  // Grid parameters
  const [demand, setDemand] = useState(450); 
  const [renewableGen, setRenewableGen] = useState(200); 
  const [baseGen, setBaseGen] = useState(250); 
  const [batteryMode, setBatteryMode] = useState<'IDLE' | 'CHARGE' | 'DISCHARGE'>('IDLE');
  const [batteryLevel, setBatteryLevel] = useState(500); 
  const [reserveActive, setReserveActive] = useState(false);
  const [reserveOutput, setReserveOutput] = useState(0);
  const [shedSectors, setShedSectors] = useState<string[]>([]);

  // Derived Grid Health
  const [frequency, setFrequency] = useState(50.0); 
  const [frequencyHistory, setFrequencyHistory] = useState<number[]>([]);

  const requestRef = useRef<number>(null);

  const SECTORS = [
    { id: 'RES', name: 'Residential', load: 150 },
    { id: 'IND', name: 'Industrial', load: 200 },
    { id: 'HSP', name: 'Critical (Hospital)', load: 100, untouchable: true },
  ];

  // Added toggleShed function to fix "Cannot find name 'toggleShed'" error
  const toggleShed = (id: string) => {
    setShedSectors(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const resetGameState = () => {
    setIsPlaying(false);
    setShiftProgress(0);
    setIsSuccess(false);
    setIsFailure(false);
    setFrequency(50.0);
    setFrequencyHistory([]);
    setBatteryLevel(500);
    setBatteryMode('IDLE');
    setReserveActive(false);
    setReserveOutput(0);
    setShedSectors([]);
    setDemand(450);
    setRenewableGen(200);
    setOutOfBoundsStartTime(null);
    setSecondsToCollapse(5.0);
  };

  const updateGrid = (time: number) => {
    if (!isPlaying || isSuccess || isFailure) return;

    setShiftProgress(prev => {
      if (prev >= 100) return 100;
      return prev + 0.08; 
    });

    const cycle = (time / 4000);
    const targetDemand = 420 + Math.sin(cycle) * 120 + (Math.random() - 0.5) * 10;
    const actualDemand = targetDemand - shedSectors.reduce((acc, id) => acc + (SECTORS.find(s => s.id === id)?.load || 0), 0);
    setDemand(actualDemand);

    const currentRenewables = 220 + Math.cos(cycle * 0.8) * 90 + (Math.random() - 0.5) * 10;
    setRenewableGen(currentRenewables);

    let batteryImpact = 0;
    if (batteryMode === 'CHARGE' && batteryLevel < 1000) {
      batteryImpact = -40;
      setBatteryLevel(prev => Math.min(1000, prev + 0.8));
    } else if (batteryMode === 'DISCHARGE' && batteryLevel > 0) {
      batteryImpact = 40;
      setBatteryLevel(prev => Math.max(0, prev - 0.8));
    }

    if (reserveActive) {
      setReserveOutput(prev => Math.min(120, prev + 1.2));
    } else {
      setReserveOutput(prev => Math.max(0, prev - 0.8));
    }

    const totalGen = baseGen + currentRenewables + batteryImpact + reserveOutput;
    const netPower = totalGen - actualDemand;
    
    setFrequency(prev => {
      const inertia = 400; // Even more inertia for smoother control
      const accel = netPower / inertia;
      const restoringForce = (prev - 50) * 0.05; 
      const newF = prev + accel - restoringForce;
      
      setFrequencyHistory(h => [...h, newF].slice(-80));
      return newF;
    });

    requestRef.current = requestAnimationFrame(updateGrid);
  };

  useEffect(() => {
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(updateGrid);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [isPlaying, batteryMode, reserveActive, shedSectors]);

  useEffect(() => {
    if (!isPlaying || isSuccess || isFailure) return;

    if (shiftProgress >= 100) {
      setIsSuccess(true);
      setTimeout(onComplete, 4000);
      return;
    }
    
    // Violation Detection with 5s Grace Period
    const isViolated = frequency < 48.5 || frequency > 51.5;
    
    if (isViolated) {
      if (outOfBoundsStartTime === null) {
        setOutOfBoundsStartTime(Date.now());
      } else {
        const elapsed = (Date.now() - outOfBoundsStartTime) / 1000;
        const remaining = Math.max(0, 5 - elapsed);
        setSecondsToCollapse(remaining);
        
        if (elapsed >= 5) {
          setIsFailure(true);
          setIsPlaying(false);
        }
      }
    } else {
      setOutOfBoundsStartTime(null);
      setSecondsToCollapse(5.0);
    }
  }, [shiftProgress, frequency, isSuccess, isPlaying, outOfBoundsStartTime]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {/* Overlays */}
        {isSuccess && (
          <div className="absolute inset-0 bg-green-600/95 flex flex-col items-center justify-center z-[200] animate-in fade-in duration-500 text-center p-12">
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-8 animate-bounce">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"/></svg>
            </div>
            <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Shift Complete</h2>
            <p className="text-green-100 text-xl font-medium max-w-xl italic">The grid remained stable under your watch. Final sequence authorized.</p>
          </div>
        )}

        {isFailure && (
          <div className="absolute inset-0 bg-red-900/95 flex flex-col items-center justify-center z-[200] animate-in zoom-in duration-300 text-center p-12">
            <div className="mb-6">
               <svg className="w-24 h-24 text-white mx-auto animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            </div>
            <h2 className="text-6xl font-black text-white mb-4 tracking-tighter italic uppercase">Grid Collapse</h2>
            <p className="text-red-200 text-xl mb-8 uppercase font-bold tracking-widest">Frequency violation sustained for 5s. <br/>Cascading blackout initiated.</p>
            <button onClick={resetGameState} className="bg-white text-red-900 px-12 py-4 rounded-xl font-black text-xl hover:bg-red-100 transition-all uppercase tracking-widest shadow-2xl active:scale-95">Re-Initialize Grid</button>
          </div>
        )}

        {!isPlaying && !isSuccess && !isFailure && (
          <div className="absolute inset-0 bg-slate-900/95 z-[150] flex flex-col items-center justify-center text-center p-12">
             <div className="text-blue-500 mb-6"><svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg></div>
             <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-tighter">Grid Load Balancer</h2>
             <p className="text-slate-400 max-w-lg mb-8 font-medium italic">
                A 5.0s stability buffer is granted. If the grid remains outside <span className="text-white font-bold underline decoration-blue-500">50.0Hz ±1.5Hz</span> for more than 5 seconds, the system will collapse.
             </p>
             <button onClick={() => setIsPlaying(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-12 py-5 rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-blue-900/30 transition-all active:scale-95">Take Control</button>
          </div>
        )}

        {/* Warning Toast */}
        {outOfBoundsStartTime !== null && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600 border-2 border-white/50 text-white px-8 py-3 rounded-2xl z-[160] shadow-2xl flex items-center gap-6 animate-pulse">
            <div className="text-3xl font-black font-mono">{secondsToCollapse.toFixed(1)}s</div>
            <div className="text-left">
               <div className="text-[10px] font-black uppercase tracking-widest leading-none">CRITICAL FREQUENCY</div>
               <div className="text-[9px] opacity-80 uppercase font-bold tracking-tighter">Collapse Imminent: Balance Gen/Load Now</div>
            </div>
          </div>
        )}

        <div className="mb-10 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Level 10: The Grid Master</h2>
            <p className="text-slate-400 text-sm italic max-w-2xl leading-relaxed">
              Maintain stability within <span className="text-blue-400 font-bold">±1.5Hz</span>. You have a 5-second corrective window.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Shift Progress</div>
             <div className="w-48 h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-blue-500 transition-all" style={{ width: `${shiftProgress}%` }}></div>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Frequency & Graph Section */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-black rounded-3xl border-2 border-slate-800 p-8 relative flex flex-col items-center justify-center overflow-hidden shadow-inner aspect-[16/8]">
                {/* Meter Background Grid */}
                <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#3b82f6_1px,transparent_1px)] bg-[size:20px_20px]"></div>
                
                {/* Analog Meter */}
                <div className="relative w-full max-sm aspect-square flex flex-col items-center justify-center">
                   <div className="absolute inset-0 border-8 border-slate-800 rounded-full"></div>
                   {/* Scale Markers */}
                   {[...Array(11)].map((_, i) => (
                     <div key={i} className="absolute inset-0 flex justify-center py-2" style={{ transform: `rotate(${(i - 5) * 15}deg)` }}>
                        <div className={`w-0.5 h-4 ${i === 5 ? 'bg-blue-500' : 'bg-slate-700'}`}></div>
                     </div>
                   ))}
                   {/* Needle */}
                   <div 
                    className={`w-1 h-32 absolute bottom-1/2 origin-bottom transition-transform duration-200 ${outOfBoundsStartTime ? 'bg-red-500' : 'bg-blue-400'}`}
                    style={{ transform: `rotate(${(frequency - 50) * 45}deg)` }}
                   ></div>
                   <div className="w-4 h-4 bg-slate-400 rounded-full z-10"></div>
                   
                   <div className="mt-40 text-center">
                      <div className={`text-6xl font-mono font-black tracking-tighter ${Math.abs(frequency - 50) < 0.2 ? 'text-blue-500' : outOfBoundsStartTime ? 'text-red-500' : 'text-orange-500'}`}>
                        {frequency.toFixed(2)}
                      </div>
                      <div className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">Hertz (Frequency)</div>
                   </div>
                </div>

                <div className="absolute bottom-6 left-6 right-6 h-12 flex items-end gap-1 opacity-40">
                   {frequencyHistory.map((f, i) => (
                     <div key={i} className="flex-1 bg-blue-500/50 rounded-t-sm" style={{ height: `${Math.max(1, Math.min(100, Math.abs(f - 48.5) / 3 * 100))}%` }}></div>
                   ))}
                </div>
            </div>

            {/* Power Flow HUD */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {[
                 { label: 'City Load', val: demand, unit: 'MW', color: 'text-red-400', bg: 'bg-red-400/5' },
                 { label: 'Renewables', val: renewableGen, unit: 'MW', color: 'text-green-400', bg: 'bg-green-400/5' },
                 { label: 'Base Plant', val: baseGen, unit: 'MW', color: 'text-slate-400', bg: 'bg-slate-400/5' },
                 { label: 'Net Power', val: (baseGen + renewableGen + (batteryMode === 'DISCHARGE' ? 40 : batteryMode === 'CHARGE' ? -40 : 0) + reserveOutput) - demand, unit: 'MW', color: 'text-blue-400', bg: 'bg-blue-400/5' },
               ].map((stat, i) => (
                 <div key={i} className={`${stat.bg} border border-slate-800 p-4 rounded-2xl`}>
                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">{stat.label}</div>
                    <div className={`text-xl font-mono font-black ${stat.color}`}>{stat.val > 0 && stat.label === 'Net Power' ? '+' : ''}{stat.val.toFixed(1)} <span className="text-[10px] font-normal opacity-50">{stat.unit}</span></div>
                 </div>
               ))}
            </div>
          </div>

          {/* Controls Panel */}
          <div className="flex flex-col gap-6 bg-slate-950/50 p-8 rounded-3xl border border-slate-800 h-fit">
             <h3 className="text-sm font-black text-white uppercase tracking-tighter border-b border-slate-800 pb-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                Load Control Center
             </h3>

             {/* Battery System */}
             <div className="space-y-4">
                <div className="flex justify-between items-end">
                   <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Battery Reserve</div>
                   <div className="text-xs font-mono text-blue-400 font-bold">{Math.floor(batteryLevel / 10)}%</div>
                </div>
                <div className="h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                   <div className="h-full bg-blue-500 transition-all duration-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{ width: `${batteryLevel / 10}%` }}></div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                   {['CHARGE', 'IDLE', 'DISCHARGE'].map(mode => (
                     <button 
                      key={mode}
                      onClick={() => setBatteryMode(mode as any)}
                      className={`py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${batteryMode === mode ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-900 text-slate-500 hover:text-slate-300'}`}
                     >
                       {mode}
                     </button>
                   ))}
                </div>
             </div>

             {/* Reserve Generator */}
             <div className="pt-6 border-t border-slate-800 space-y-4">
                <div className="flex justify-between items-center">
                   <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Reserve Turbine</div>
                   <div className="text-[9px] font-bold text-orange-500 uppercase tracking-tighter">{reserveOutput > 0 ? `${Math.floor(reserveOutput)}MW ACTIVE` : 'OFFLINE'}</div>
                </div>
                <button 
                  onClick={() => setReserveActive(!reserveActive)}
                  className={`w-full py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all border-2
                    ${reserveActive ? 'bg-orange-600/10 border-orange-500 text-orange-500 animate-pulse' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-600'}
                  `}
                >
                  {reserveActive ? 'Throttling Turbine...' : 'Ignite Reserve Plant'}
                </button>
             </div>

             {/* Load Shedding */}
             <div className="pt-6 border-t border-slate-800 space-y-4">
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Manual Load Shedding</div>
                <div className="space-y-2">
                   {SECTORS.map(s => (
                     <button 
                      key={s.id}
                      onClick={() => toggleShed(s.id)}
                      disabled={s.untouchable}
                      className={`w-full p-4 rounded-xl flex justify-between items-center transition-all border
                        ${shedSectors.includes(s.id) ? 'bg-red-600/10 border-red-500/50 text-red-500 grayscale' : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'}
                        ${s.untouchable ? 'opacity-50 cursor-not-allowed border-dashed' : ''}
                      `}
                     >
                        <div className="text-left">
                           <div className="text-[9px] font-black uppercase tracking-tighter">{s.name}</div>
                           <div className="text-[8px] font-bold opacity-50">{s.load} MW Potential</div>
                        </div>
                        <div className={`w-8 h-4 rounded-full relative transition-colors ${shedSectors.includes(s.id) ? 'bg-red-500' : 'bg-green-600'}`}>
                           <div className={`absolute top-1 w-2 h-2 bg-white rounded-full transition-all ${shedSectors.includes(s.id) ? 'right-1' : 'left-1'}`}></div>
                        </div>
                     </button>
                   ))}
                </div>
             </div>

             <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800 italic text-[9px] text-slate-500 leading-relaxed text-center font-medium">
               Pro Tip: When frequency rises (Generation &gt; Demand), switch battery to CHARGE. When it falls, IGNITE the reserve turbine or SHED the residential load.
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GridOperatorPuzzle;