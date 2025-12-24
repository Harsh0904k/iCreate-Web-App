import React, { useState, useEffect, useRef } from 'react';

interface IntegratedPuzzleProps {
  onComplete: () => void;
}

const IntegratedPuzzle: React.FC<IntegratedPuzzleProps> = ({ onComplete }) => {
  // Target values (hidden from user)
  const targetFreq = useRef(Math.random() * 4 + 1);
  const targetAmp = useRef(Math.random() * 40 + 20);
  const targetPhase = useRef(Math.random() * Math.PI * 2);

  // User control values
  const [freq, setFreq] = useState(2.5);
  const [amp, setAmp] = useState(30);
  const [phase, setPhase] = useState(0);

  const [isLocked, setIsLocked] = useState(false);
  const [lockPercent, setLockPercent] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);

  const checkLock = () => {
    const freqDiff = Math.abs(freq - targetFreq.current);
    const ampDiff = Math.abs(amp - targetAmp.current);
    // Normalize phase diff
    const phaseDiff = Math.abs(Math.atan2(Math.sin(phase - targetPhase.current), Math.cos(phase - targetPhase.current)));

    const score = 1 - (freqDiff / 4 + ampDiff / 40 + phaseDiff / Math.PI) / 3;
    const percent = Math.max(0, Math.floor(score * 100));
    setLockPercent(percent);

    // Update threshold to strictly more than 95% as requested
    if (percent > 95 && !isLocked) {
      setIsLocked(true);
      setTimeout(onComplete, 2500);
    }
  };

  useEffect(() => {
    checkLock();
  }, [freq, amp, phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;
    const animate = () => {
      t += 0.05;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw Grid
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
      }

      const drawWave = (f: number, a: number, p: number, color: string, glow: string, isTarget: boolean) => {
        ctx.beginPath();
        ctx.lineWidth = isTarget ? 2 : 4;
        ctx.strokeStyle = color;
        ctx.shadowBlur = isLocked ? 20 : 10;
        ctx.shadowColor = glow;

        for (let x = 0; x < canvas.width; x++) {
          const y = (canvas.height / 2) + Math.sin(x * 0.05 * f + p + t) * a;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      };

      // Target Wave (Red)
      drawWave(targetFreq.current, targetAmp.current, targetPhase.current, '#ef4444', '#7f1d1d', true);
      
      // User Wave (Blue)
      drawWave(freq, amp, phase, isLocked ? '#22c55e' : '#3b82f6', isLocked ? '#14532d' : '#1e3a8a', false);

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [freq, amp, phase, isLocked]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isLocked && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             SIGNAL STABILIZED. PHASE LOCK ACQUIRED.
          </div>
        )}

        <div className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 9: The Signal Synchronizer</h2>
            <p className="text-slate-400 text-xs italic">
              Adjust the signal parameters to match the reference carrier wave.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Lock Integrity</div>
             <div className={`text-2xl font-mono font-black ${lockPercent > 80 ? 'text-green-500' : 'text-blue-500'}`}>{lockPercent}%</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Visualizer */}
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden shadow-inner relative">
             <canvas 
               ref={canvasRef} 
               width={500} 
               height={300} 
               className="w-full h-full"
             />
             <div className="absolute top-4 left-4 flex gap-2">
                <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-[9px] font-bold text-red-500">
                   <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div> SOURCE_REF
                </div>
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[9px] font-bold text-blue-500">
                   <div className={`w-1.5 h-1.5 rounded-full ${isLocked ? 'bg-green-500' : 'bg-blue-500 animate-pulse'}`}></div> {isLocked ? 'SIGNAL_LOCKED' : 'USER_OUTPUT'}
                </div>
             </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-6 justify-center bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
            <div className="space-y-4">
               <div>
                  <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    <span>Frequency</span>
                    <span className="text-blue-400 font-mono">{freq.toFixed(2)} Hz</span>
                  </div>
                  <input 
                    type="range" min="1" max="5" step="0.01" 
                    value={freq} onChange={(e) => setFreq(parseFloat(e.target.value))}
                    disabled={isLocked}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
               </div>

               <div>
                  <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    <span>Amplitude</span>
                    <span className="text-blue-400 font-mono">{amp.toFixed(0)} mV</span>
                  </div>
                  <input 
                    type="range" min="10" max="60" step="1" 
                    value={amp} onChange={(e) => setAmp(parseFloat(e.target.value))}
                    disabled={isLocked}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
               </div>

               <div>
                  <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                    <span>Phase Shift</span>
                    <span className="text-blue-400 font-mono">{(phase * 180 / Math.PI).toFixed(0)}°</span>
                  </div>
                  <input 
                    type="range" min="0" max={Math.PI * 2} step="0.01" 
                    value={phase} onChange={(e) => setPhase(parseFloat(e.target.value))}
                    disabled={isLocked}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
               </div>
            </div>

            <div className="pt-4 border-t border-slate-800">
               <div className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] mb-4">Diagnostic HUD</div>
               <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-slate-500">BIAS:</div>
                    <div className="text-white">0.023v</div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-slate-500">SNR:</div>
                    <div className="text-white">42.1dB</div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntegratedPuzzle;