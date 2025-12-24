
import React, { useState, useEffect, useMemo, useRef } from 'react';

interface Point {
  x: number;
  y: number;
}

interface LidarPuzzleProps {
  onComplete: () => void;
}

const LidarPuzzle: React.FC<LidarPuzzleProps> = ({ onComplete }) => {
  const [tx, setTx] = useState(40); // Translation X
  const [ty, setTy] = useState(-30); // Translation Y
  const [rotation, setRotation] = useState(45); // Rotation in degrees
  const [isSuccess, setIsSuccess] = useState(false);
  const [mse, setMse] = useState(100); // Mean Squared Error
  const [stableTime, setStableTime] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Generate a random geometric shape (the "Reference Scan")
  const referencePoints = useMemo(() => {
    const pts: Point[] = [];
    // A simple robot chassis shape
    for (let i = -50; i <= 50; i += 10) {
      pts.push({ x: i, y: -30 }); // Top
      pts.push({ x: i, y: 30 });  // Bottom
    }
    for (let i = -30; i <= 30; i += 10) {
      pts.push({ x: -50, y: i }); // Left
      pts.push({ x: 50, y: i });  // Right
    }
    // "Sensor" noise/distortion in reference
    return pts.map(p => ({
      x: p.x + (Math.random() - 0.5) * 2,
      y: p.y + (Math.random() - 0.5) * 2
    }));
  }, []);

  // Targets for alignment (hidden)
  const targetTx = useRef((Math.random() - 0.5) * 40);
  const targetTy = useRef((Math.random() - 0.5) * 40);
  const targetRot = useRef(Math.random() * 360);

  // Transform points based on user inputs
  const transformedPoints = useMemo(() => {
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return referencePoints.map(p => {
      // 1. Rotate
      const rx = p.x * cos - p.y * sin;
      const ry = p.x * sin + p.y * cos;
      // 2. Translate
      return {
        x: rx + tx,
        y: ry + ty
      };
    });
  }, [tx, ty, rotation, referencePoints]);

  // Hidden Target points to match against
  const targetPoints = useMemo(() => {
    const rad = (targetRot.current * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return referencePoints.map(p => {
      const rx = p.x * cos - p.y * sin;
      const ry = p.x * sin + p.y * cos;
      return {
        x: rx + targetTx.current,
        y: ry + targetTy.current
      };
    });
  }, [referencePoints]);

  useEffect(() => {
    // Calculate alignment error (Mean Squared Error)
    let totalDist = 0;
    transformedPoints.forEach((p, i) => {
      const tp = targetPoints[i];
      const dist = Math.pow(p.x - tp.x, 2) + Math.pow(p.y - tp.y, 2);
      totalDist += dist;
    });
    const currentMse = totalDist / transformedPoints.length;
    setMse(currentMse);

    if (currentMse < 12) {
      setStableTime(prev => prev + 1);
    } else {
      setStableTime(0);
    }
  }, [transformedPoints, targetPoints]);

  useEffect(() => {
    if (stableTime > 60 && !isSuccess) {
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    }
  }, [stableTime, isSuccess]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Draw Grid
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
      }

      // Draw Target Scan (Static Ghost)
      ctx.fillStyle = '#1e3a8a';
      targetPoints.forEach(p => {
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Live Scan (User Controlled)
      ctx.fillStyle = isSuccess ? '#22c55e' : '#3b82f6';
      ctx.shadowBlur = isSuccess ? 15 : 5;
      ctx.shadowColor = isSuccess ? '#22c55e' : '#3b82f6';
      
      transformedPoints.forEach(p => {
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;

      // Draw LiDAR origin
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx + tx, cy + ty, 6, 0, Math.PI * 2);
      ctx.fill();
    };

    render();
  }, [transformedPoints, targetPoints, isSuccess, tx, ty]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             SCAN ALIGNED. SLAM POSE ESTIMATED.
          </div>
        )}

        <div className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 8: LiDAR Scan Matching</h2>
            <p className="text-slate-400 text-xs italic">
              Perform point-to-point registration to align the sensor data with the map profile.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Registration Error (MSE)</div>
             <div className={`text-2xl font-mono font-black ${mse < 20 ? 'text-green-500' : 'text-blue-500'}`}>
               {mse.toFixed(2)}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-black rounded-2xl border-2 border-slate-800 overflow-hidden relative aspect-square shadow-inner">
             <canvas ref={canvasRef} width={500} height={500} className="w-full h-full" />
             <div className="absolute top-4 left-4 flex gap-3">
                <div className="bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg">
                   <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">ICP Convergence</div>
                   <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-1">
                      <div 
                        className="h-full bg-blue-500 transition-all" 
                        style={{ width: `${Math.min(100, (stableTime / 60) * 100)}%` }}
                      ></div>
                   </div>
                </div>
             </div>
          </div>

          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-6">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Translation X</span>
                      <span className="text-blue-400 font-mono">{tx.toFixed(1)}u</span>
                   </div>
                   <input 
                    type="range" min="-150" max="150" step="0.5" 
                    value={tx} onChange={(e) => setTx(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Translation Y</span>
                      <span className="text-blue-400 font-mono">{ty.toFixed(1)}u</span>
                   </div>
                   <input 
                    type="range" min="-150" max="150" step="0.5" 
                    value={ty} onChange={(e) => setTy(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                      <span>Rotation (θ)</span>
                      <span className="text-blue-400 font-mono">{rotation.toFixed(1)}°</span>
                   </div>
                   <input 
                    type="range" min="0" max="360" step="0.5" 
                    value={rotation} onChange={(e) => setRotation(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
             </div>

             <div className="pt-6 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-3">Slam Transform Matrix</div>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-[9px] space-y-1">
                   <div className="text-slate-500">[ cosθ -sinθ Tx ]</div>
                   <div className="text-slate-500">[ sinθ  cosθ Ty ]</div>
                   <div className="text-slate-500">[  0      0     1  ]</div>
                </div>
             </div>

             <div className="mt-auto bg-slate-900/50 p-4 rounded-xl border border-slate-800 italic text-[9px] text-slate-500 leading-relaxed">
               Robotics Tip: LiDAR sensors provide point clouds. Aligning them (Point Cloud Registration) is key to simultaneous localization and mapping (SLAM). Start with Rotation, then fine-tune Translation.
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LidarPuzzle;
