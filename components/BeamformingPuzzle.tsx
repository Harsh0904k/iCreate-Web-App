
import React, { useState, useEffect, useMemo, useRef } from 'react';

interface BeamformingPuzzleProps {
  onComplete: () => void;
}

const BeamformingPuzzle: React.FC<BeamformingPuzzleProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState(0); // Phase shift in radians
  const [power, setPower] = useState(0.5); // Power ratio
  const [isSuccess, setIsSuccess] = useState(false);
  const [sir, setSir] = useState(0); // Signal-to-Interference Ratio
  const [stableTime, setStableTime] = useState(0);

  // Targets generated once per session
  const targetAngle = useMemo(() => (Math.random() * 0.8 - 0.4) * Math.PI, []); // -72 to +72 degrees
  const interferenceAngle = useMemo(() => {
    let ang = (Math.random() * 1.2 - 0.6) * Math.PI;
    while (Math.abs(ang - targetAngle) < 0.4) {
      ang = (Math.random() * 1.2 - 0.6) * Math.PI;
    }
    return ang;
  }, [targetAngle]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Phased Array Physics Simulation
  const getGain = (angle: number, p: number, ph: number) => {
    // Two-element array gain formula: |1 + e^(j * (k*d*sin(theta) + phase))|
    // Simplified for 2D visualization
    const d_lambda = 0.5; // Element spacing in wavelengths
    const k = 2 * Math.PI;
    const pathDiff = k * d_lambda * Math.sin(angle);
    const real = 1 + p * Math.cos(pathDiff + ph);
    const imag = p * Math.sin(pathDiff + ph);
    return Math.sqrt(real * real + imag * imag) / (1 + p); // Normalized gain 0-1
  };

  useEffect(() => {
    const signal = getGain(targetAngle, power, phase);
    const interference = getGain(interferenceAngle, power, phase);
    
    // Calculate SIR in dB
    const ratio = interference < 0.01 ? 40 : 20 * Math.log10(signal / (interference + 0.01));
    setSir(ratio);

    if (ratio > 22 && signal > 0.8) {
      setStableTime(prev => prev + 1);
    } else {
      setStableTime(0);
    }
  }, [phase, power, targetAngle, interferenceAngle]);

  useEffect(() => {
    if (stableTime > 90 && !isSuccess) {
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    }
  }, [stableTime, isSuccess]);

  // Visualization logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h - 40;
      const radius = h - 80;

      ctx.clearRect(0, 0, w, h);

      // Radar rings
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (radius / 4) * r, Math.PI, 0);
        ctx.stroke();
      }
      
      // Radial lines
      for (let deg = -90; deg <= 90; deg += 30) {
        const r = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.sin(r) * radius, cy - Math.cos(r) * radius);
        ctx.stroke();
      }

      // Draw Radiation Pattern (Lobe)
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isSuccess ? '#22c55e' : '#3b82f6';
      ctx.shadowBlur = 10;
      ctx.shadowColor = isSuccess ? '#22c55e' : '#3b82f6';
      
      for (let deg = -90; deg <= 90; deg += 1) {
        const rad = (deg * Math.PI) / 180;
        const gain = getGain(rad, power, phase);
        const px = cx + Math.sin(rad) * gain * radius;
        const py = cy - Math.cos(rad) * gain * radius;
        if (deg === -90) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw Interference Source (Red)
      const ix = cx + Math.sin(interferenceAngle) * radius;
      const iy = cy - Math.cos(interferenceAngle) * radius;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(ix, iy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(ix, iy, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '10px font-mono';
      ctx.fillText('JAMMER', ix + 10, iy);

      // Draw Target (Green/Gold)
      const tx = cx + Math.sin(targetAngle) * radius;
      const ty = cy - Math.cos(targetAngle) * radius;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(tx, ty, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(tx, ty, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillText('SATELLITE', tx + 15, ty);

      // Ground elements
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 30, cy, 60, 10);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(cx - 15, cy - 5, 5, 5);
      ctx.fillRect(cx + 10, cy - 5, 5, 5);
    };

    render();
  }, [phase, power, targetAngle, interferenceAngle, isSuccess]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             PHASE LOCKED. BEAM OPTIMIZED.
          </div>
        )}

        <div className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 8: Phased Array Beamforming</h2>
            <p className="text-slate-400 text-xs italic">
              Steer the primary beam to the Satellite while placing a null on the Jammer.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Link Integrity</div>
             <div className={`text-2xl font-mono font-black ${sir > 20 ? 'text-green-500' : 'text-blue-500'}`}>
               {sir.toFixed(1)} dB
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden relative aspect-square shadow-inner">
             <canvas ref={canvasRef} width={500} height={500} className="w-full h-full" />
             
             <div className="absolute top-4 left-4 flex gap-3">
                <div className="bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg">
                   <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Alignment Progress</div>
                   <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-1">
                      <div 
                        className="h-full bg-blue-500 transition-all" 
                        style={{ width: `${Math.min(100, (stableTime / 90) * 100)}%` }}
                      ></div>
                   </div>
                </div>
             </div>
          </div>

          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-6">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Phase Shift (ΔΦ)</span>
                      <span className="text-blue-400 font-mono">{(phase * 180 / Math.PI).toFixed(0)}°</span>
                   </div>
                   <input 
                    type="range" min={-Math.PI} max={Math.PI} step="0.01" 
                    value={phase} onChange={(e) => setPhase(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Element Power Ratio</span>
                      <span className="text-blue-400 font-mono">{power.toFixed(2)}</span>
                   </div>
                   <input 
                    type="range" min="0" max="1" step="0.01" 
                    value={power} onChange={(e) => setPower(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
             </div>

             <div className="pt-6 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-3">Signal Analysis HUD</div>
                <div className="space-y-2 text-[10px] font-mono">
                   <div className="flex justify-between"><span className="text-slate-500">Target Gain:</span><span className="text-white">{(getGain(targetAngle, power, phase)*100).toFixed(1)}%</span></div>
                   <div className="flex justify-between"><span className="text-slate-500">Jammer Leakage:</span><span className="text-red-400">{(getGain(interferenceAngle, power, phase)*100).toFixed(1)}%</span></div>
                   <div className="flex justify-between font-bold"><span className="text-slate-500">SIR Threshold:</span><span className="text-green-500">{"> 22.0 dB"}</span></div>
                </div>
             </div>

             <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800 italic text-[9px] text-slate-500 leading-relaxed">
               RF Engineering Tip: Use Phase Shift to steer the main lobe. Use Power Ratio to sharpen the beam and minimize side-lobe interference (nulling).
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BeamformingPuzzle;
