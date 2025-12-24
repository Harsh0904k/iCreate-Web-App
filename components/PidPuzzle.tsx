
import React, { useState, useEffect, useRef } from 'react';

interface PidPuzzleProps {
  onComplete: () => void;
}

const PidPuzzle: React.FC<PidPuzzleProps> = ({ onComplete }) => {
  // PID Constants set by user
  const [kp, setKp] = useState(0.5);
  const [ki, setKi] = useState(0.01);
  const [kd, setKd] = useState(0.1);

  // Simulation State
  const [altitude, setAltitude] = useState(250); // Drone altitude
  const [velocity, setVelocity] = useState(0);
  const [integral, setIntegral] = useState(0);
  const [prevError, setPrevError] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [stableTime, setStableTime] = useState(0);
  
  const targetAltitude = 250;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  const historyRef = useRef<number[]>([]);

  // Physical constants
  const gravity = 0.15;
  const dt = 1;
  const noiseScale = 0.4;

  useEffect(() => {
    const animate = () => {
      setAltitude(prevAlt => {
        const error = targetAltitude - prevAlt;
        const currentIntegral = integral + error;
        const derivative = error - prevError;
        
        // PID Control Signal (Thrust)
        const thrust = (kp * error) + (ki * currentIntegral) + (kd * derivative);
        
        // Environmental noise (wind)
        const wind = (Math.random() - 0.5) * noiseScale;
        
        // Physics update
        const acceleration = thrust - gravity + wind;
        const newVelocity = velocity + acceleration;
        const newAltitude = prevAlt + newVelocity;

        // Update tracking states (via refs/state for next frame)
        setIntegral(currentIntegral * 0.99); // Slight bleed to prevent integral windup
        setPrevError(error);
        setVelocity(newVelocity);

        // Track stability
        if (Math.abs(error) < 5 && Math.abs(newVelocity) < 0.5) {
          setStableTime(st => st + 1);
        } else {
          setStableTime(0);
        }

        // Keep history for graph
        historyRef.current = [...historyRef.current.slice(-199), newAltitude];

        return newAltitude;
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [kp, ki, kd, velocity, integral, prevError]);

  useEffect(() => {
    if (stableTime > 180 && !isSuccess) { // ~3 seconds at 60fps
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    }
  }, [stableTime, isSuccess]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 40) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 20) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
    }

    // Draw Setpoint line
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw History Graph
    ctx.beginPath();
    ctx.strokeStyle = isSuccess ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 2;
    historyRef.current.forEach((alt, i) => {
      const x = i * (canvas.width / 200);
      const y = canvas.height - alt;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw Drone (Simple representation)
    const droneY = canvas.height - altitude;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(canvas.width - 40, droneY - 5, 20, 10);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(canvas.width - 45, droneY - 10, 30, 2); // Propeller
  }, [altitude, isSuccess]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             SYSTEM STABILIZED. PID LOOP LOCKED.
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 8: PID Flight Controller</h2>
          <p className="text-slate-400 text-xs italic">
            Tune the Proportional, Integral, and Derivative gains to stabilize the drone in the wind tunnel. 
            Maintain altitude at 250 units for 3 seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden relative h-[300px]">
             <canvas ref={canvasRef} width={600} height={300} className="w-full h-full" />
             <div className="absolute top-4 left-4 bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg">
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Stability Counter</div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full mt-1">
                   <div 
                    className="h-full bg-blue-500 transition-all" 
                    style={{ width: `${Math.min(100, (stableTime / 180) * 100)}%` }}
                   ></div>
                </div>
             </div>
          </div>

          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-4">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Proportional (Kp)</span>
                      <span className="text-blue-400 font-mono">{kp.toFixed(3)}</span>
                   </div>
                   <input 
                    type="range" min="0" max="2" step="0.001" 
                    value={kp} onChange={(e) => setKp(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Integral (Ki)</span>
                      <span className="text-blue-400 font-mono">{ki.toFixed(4)}</span>
                   </div>
                   <input 
                    type="range" min="0" max="0.1" step="0.0001" 
                    value={ki} onChange={(e) => setKi(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Derivative (Kd)</span>
                      <span className="text-blue-400 font-mono">{kd.toFixed(3)}</span>
                   </div>
                   <input 
                    type="range" min="0" max="5" step="0.001" 
                    value={kd} onChange={(e) => setKd(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
             </div>

             <div className="pt-4 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-3">Live Telemetry</div>
                <div className="space-y-2 text-[10px] font-mono">
                   <div className="flex justify-between"><span className="text-slate-500">Altitude:</span><span className="text-white">{altitude.toFixed(1)}u</span></div>
                   <div className="flex justify-between"><span className="text-slate-500">Error:</span><span className={Math.abs(targetAltitude - altitude) < 5 ? 'text-green-500' : 'text-red-500'}>{(targetAltitude - altitude).toFixed(1)}u</span></div>
                   <div className="flex justify-between"><span className="text-slate-500">Vel Z:</span><span className="text-blue-400">{velocity.toFixed(3)}u/s</span></div>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PidPuzzle;
