
import React, { useState, useEffect, useMemo, useRef } from 'react';

interface RoboticArmPuzzleProps {
  onComplete: () => void;
}

const RoboticArmPuzzle: React.FC<RoboticArmPuzzleProps> = ({ onComplete }) => {
  const [theta1, setTheta1] = useState(0); // Base joint angle (degrees)
  const [theta2, setTheta2] = useState(0); // Elbow joint angle (degrees)
  const [isSuccess, setIsSuccess] = useState(false);
  const [stableTime, setStableTime] = useState(0);

  const l1 = 120; // Length of segment 1
  const l2 = 100; // Length of segment 2
  const origin = { x: 300, y: 300 };

  // Random target point within reachable workspace
  const target = useMemo(() => {
    const r1 = 80;
    const r2 = 200;
    const angle = Math.random() * Math.PI - Math.PI / 2;
    const dist = r1 + Math.random() * (r2 - r1);
    return {
      x: origin.x + Math.cos(angle) * dist,
      y: origin.y + Math.sin(angle) * dist
    };
  }, []);

  const obstacle = useMemo(() => ({
    x: (origin.x + target.x) / 2 + (Math.random() - 0.5) * 40,
    y: (origin.y + target.y) / 2 + (Math.random() - 0.5) * 40,
    r: 25
  }), [target]);

  // Forward Kinematics
  const p1 = useMemo(() => {
    const rad1 = (theta1 * Math.PI) / 180;
    return {
      x: origin.x + Math.cos(rad1) * l1,
      y: origin.y + Math.sin(rad1) * l1
    };
  }, [theta1]);

  const p2 = useMemo(() => {
    const rad1 = (theta1 * Math.PI) / 180;
    const rad2 = ((theta1 + theta2) * Math.PI) / 180;
    return {
      x: p1.x + Math.cos(rad2) * l2,
      y: p1.y + Math.sin(rad2) * l2
    };
  }, [p1, theta1, theta2]);

  // Check collision with obstacle
  const checkCollision = (a: {x:number, y:number}, b: {x:number, y:number}, obs: {x:number, y:number, r:number}) => {
    const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
      const l2 = Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2);
      if (l2 === 0) return Math.sqrt(Math.pow(px - x1, 2) + Math.pow(py - y1, 2));
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = Math.max(0, Math.min(1, t));
      return Math.sqrt(Math.pow(px - (x1 + t * (x2 - x1)), 2) + Math.pow(py - (y1 + t * (y2 - y1)), 2));
    };
    return distToSegment(obs.x, obs.y, a.x, a.y, b.x, b.y) < obs.r;
  };

  const collisionDetected = checkCollision(origin, p1, obstacle) || checkCollision(p1, p2, obstacle);

  useEffect(() => {
    const distToTarget = Math.sqrt(Math.pow(p2.x - target.x, 2) + Math.pow(p2.y - target.y, 2));
    if (distToTarget < 10 && !collisionDetected) {
      setStableTime(prev => prev + 1);
    } else {
      setStableTime(0);
    }
  }, [p2, target, collisionDetected]);

  useEffect(() => {
    if (stableTime > 60 && !isSuccess) {
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    }
  }, [stableTime, isSuccess]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             POSITION LOCKED. ARM CALIBRATED.
          </div>
        )}

        <div className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 8: Kinematic Alignment</h2>
            <p className="text-slate-400 text-xs italic">
              Adjust the joint angles to reach the target sensor. Avoid the high-voltage interference zone.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Calibration Progress</div>
             <div className={`text-2xl font-mono font-black ${stableTime > 40 ? 'text-green-500' : 'text-blue-500'}`}>
               {Math.min(100, Math.floor((stableTime / 60) * 100))}%
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden relative aspect-square shadow-inner">
             {/* Workspace Grid */}
             <div className="absolute inset-0 opacity-10 pointer-events-none bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:30px:30px]"></div>
             
             <svg viewBox="0 0 600 600" className="w-full h-full">
                {/* Obstacle / Interference Zone */}
                <circle cx={obstacle.x} cy={obstacle.y} r={obstacle.r} fill="rgba(239, 68, 68, 0.2)" stroke="#ef4444" strokeWidth="1" strokeDasharray="4 2" />
                <text x={obstacle.x} y={obstacle.y + 5} fontSize="8" textAnchor="middle" fill="#ef4444" className="font-bold uppercase tracking-widest">EM_FIELD</text>

                {/* Target Sensor */}
                <circle cx={target.x} cy={target.y} r="15" fill="none" stroke="#f59e0b" strokeWidth="2" className="animate-pulse" />
                <circle cx={target.x} cy={target.y} r="4" fill="#f59e0b" />
                <line x1={target.x - 20} y1={target.y} x2={target.x + 20} y2={target.y} stroke="#f59e0b" strokeWidth="0.5" />
                <line x1={target.x} y1={target.y - 20} x2={target.x} y2={target.y + 20} stroke="#f59e0b" strokeWidth="0.5" />

                {/* Robotic Arm */}
                <g className="transition-all duration-300">
                  {/* Base to p1 */}
                  <line x1={origin.x} y1={origin.y} x2={p1.x} y2={p1.y} stroke={collisionDetected ? '#ef4444' : '#3b82f6'} strokeWidth="12" strokeLinecap="round" />
                  {/* p1 to p2 */}
                  <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={collisionDetected ? '#ef4444' : '#3b82f6'} strokeWidth="8" strokeLinecap="round" />
                  
                  {/* Joints */}
                  <circle cx={origin.x} cy={origin.y} r="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="2" />
                  <circle cx={p1.x} cy={p1.y} r="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="2" />
                  <circle cx={p2.x} cy={p2.y} r="4" fill={isSuccess ? '#22c55e' : '#f8fafc'} className="shadow-lg" />
                </g>
             </svg>

             {collisionDetected && (
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-600/90 text-white px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest animate-pulse border border-red-400">
                 Collision Detected: Sequence Halted
               </div>
             )}
          </div>

          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-6">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Base Joint (θ1)</span>
                      <span className="text-blue-400 font-mono">{theta1.toFixed(1)}°</span>
                   </div>
                   <input 
                    type="range" min="-180" max="0" step="0.5" 
                    value={theta1} onChange={(e) => setTheta1(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Elbow Joint (θ2)</span>
                      <span className="text-blue-400 font-mono">{theta2.toFixed(1)}°</span>
                   </div>
                   <input 
                    type="range" min="-150" max="150" step="0.5" 
                    value={theta2} onChange={(e) => setTheta2(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
             </div>

             <div className="pt-6 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-3">End Effector Telemetry</div>
                <div className="space-y-2 text-[10px] font-mono">
                   <div className="flex justify-between"><span className="text-slate-500">Current X:</span><span className="text-white">{p2.x.toFixed(1)}</span></div>
                   <div className="flex justify-between"><span className="text-slate-500">Current Y:</span><span className="text-white">{p2.y.toFixed(1)}</span></div>
                   <div className="flex justify-between"><span className="text-slate-500">Target Dist:</span><span className="text-orange-400">{Math.sqrt(Math.pow(p2.x-target.x, 2) + Math.pow(p2.y-target.y, 2)).toFixed(1)}u</span></div>
                </div>
             </div>

             <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800 italic text-[9px] text-slate-500 leading-relaxed">
               Inverse Kinematics Tip: Use the Base Joint to align the primary radius, then use the Elbow Joint to compensate for vertical offset. Watch out for EM_FIELD spikes.
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoboticArmPuzzle;
