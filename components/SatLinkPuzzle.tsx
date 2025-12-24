import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";

interface SatLinkPuzzleProps {
  onComplete: () => void;
}

const SatLinkPuzzle: React.FC<SatLinkPuzzleProps> = ({ onComplete }) => {
  // User Controls
  const [freqOffset, setFreqOffset] = useState(0); // kHz
  const [lnaGain, setLnaGain] = useState(15); // dB
  const [txPower, setTxPower] = useState(5); // Watts
  
  // Simulation State
  const [satPos, setSatPos] = useState(0); // 0 to 100 (Pass progress)
  const [doppler, setDoppler] = useState(0);
  const [linkMargin, setLinkMargin] = useState(0);
  const [temperature, setTemperature] = useState(25);
  const [dataReceived, setDataReceived] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [status, setStatus] = useState<'WAITING' | 'TRACKING' | 'CRITICAL' | 'COMPLETE'>('WAITING');
  
  const targetDopplerRef = useRef(0);
  const requestRef = useRef<number>(null);

  useEffect(() => {
    const simulate = () => {
      setSatPos(prev => {
        if (prev >= 100) return 100;
        return prev + 0.05;
      });

      // Calculate Target Doppler based on position
      // At start (0), satellite is approaching (positive shift)
      // At middle (50), shift is zero
      // At end (100), satellite is receding (negative shift)
      const currentTargetDoppler = (1 - (satPos / 50)) * 15; // Max 15kHz shift
      targetDopplerRef.current = currentTargetDoppler;
      setDoppler(currentTargetDoppler);

      // Link Margin calculation
      // Based on: Distance, Doppler error, Gain, and Power
      const distFactor = Math.abs(50 - satPos) / 50; // 0 at zenith, 1 at horizon
      const pathLoss = 10 * distFactor; 
      const dopplerError = Math.abs(freqOffset - currentTargetDoppler);
      const trackingLoss = dopplerError * 2; // High loss for bad tracking
      
      const currentMargin = (txPower * 1.5) + (lnaGain / 2) - pathLoss - trackingLoss;
      setLinkMargin(Math.max(-10, currentMargin));

      // Thermal simulation
      setTemperature(prev => {
        const heating = (txPower * 0.1) + (lnaGain * 0.05);
        const cooling = (prev - 25) * 0.02;
        return prev + heating - cooling;
      });

      // Data reception
      if (currentMargin > 5 && temperature < 85) {
        setDataReceived(prev => {
          if (prev >= 100) return 100;
          return prev + 0.2;
        });
      }

      requestRef.current = requestAnimationFrame(simulate);
    };

    requestRef.current = requestAnimationFrame(simulate);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [satPos, freqOffset, txPower, lnaGain, temperature]);

  useEffect(() => {
    if (dataReceived >= 100 && !isSuccess) {
      setIsSuccess(true);
      setStatus('COMPLETE');
      setTimeout(onComplete, 4000);
    }
    if (temperature > 90) setStatus('CRITICAL');
    else if (satPos > 0 && satPos < 100) setStatus('TRACKING');
  }, [dataReceived, temperature, isSuccess, satPos]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-0 bg-blue-600/95 flex flex-col items-center justify-center z-[200] animate-in fade-in duration-500 p-12 text-center">
             <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-8 animate-pulse border-4 border-white/30">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             </div>
             <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Mission Success</h2>
             <p className="text-blue-100 text-xl font-medium max-w-2xl italic leading-relaxed">
               "Satellite IC-1 Data Packet Fully Recovered. VIT Bhopal Ground Station is now officially space-grade."
             </p>
             <div className="mt-12 text-white/50 text-xs font-black uppercase tracking-[0.3em] animate-pulse">Uploading Telemetry to Leaderboard...</div>
          </div>
        )}

        <div className="mb-10 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Level 10: The Ground Station Operator</h2>
            <p className="text-slate-400 text-sm italic max-w-2xl leading-relaxed">
              <span className="text-blue-500 font-bold">MISSION:</span> CubeSat "IC-1" is performing an orbital pass. <br/>
              Manually track the <span className="text-blue-400 font-bold">Doppler Shift</span> and optimize the <span className="text-blue-400 font-bold">Link Margin</span> to download the final encrypted payload.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Downlink Progress</div>
             <div className={`text-4xl font-mono font-black ${dataReceived > 0 ? 'text-blue-500' : 'text-slate-700'}`}>
               {Math.floor(dataReceived)}%
             </div>
             <div className="w-48 h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-blue-500 transition-all" style={{ width: `${dataReceived}%` }}></div>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Visualizer: Spectrum & Pass Radar */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-black rounded-2xl border-2 border-slate-800 p-6 relative aspect-[16/9] shadow-inner overflow-hidden">
                {/* Orbit Path */}
                <div className="absolute inset-x-12 top-1/2 h-0.5 bg-slate-800/50"></div>
                <div 
                    className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 z-10"
                    style={{ left: `${satPos}%`, top: '50%' }}
                >
                    <div className={`w-full h-full ${linkMargin > 5 ? 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.8)]' : 'bg-slate-700'} rounded-lg animate-pulse flex items-center justify-center`}>
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                    </div>
                    <div className="absolute top-10 left-1/2 -translate-x-1/2 text-[8px] font-black text-slate-500 uppercase whitespace-nowrap">IC-1_CUBESAT</div>
                </div>

                {/* Ground Station */}
                <div className="absolute left-1/2 bottom-0 -translate-x-1/2 mb-4">
                    <div className="w-12 h-12 bg-slate-800 border-2 border-slate-700 rounded-full flex items-center justify-center relative">
                        <div 
                            className="w-1 h-12 bg-blue-500 absolute bottom-1/2 origin-bottom transition-transform duration-500"
                            style={{ transform: `rotate(${(satPos - 50) * 1.5}deg)` }}
                        ></div>
                        <div className="w-4 h-4 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                    </div>
                    <div className="text-[8px] font-black text-blue-500 uppercase mt-2 text-center">VITB_GROUND_STATION</div>
                </div>

                {/* UI Overlays */}
                <div className="absolute top-4 left-4 flex gap-4">
                    <div className="bg-slate-900/80 border border-slate-800 px-3 py-2 rounded-lg">
                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Doppler Shift</div>
                        <div className="text-xl font-mono text-white">{doppler.toFixed(2)} <span className="text-xs text-slate-500 italic font-normal">kHz</span></div>
                    </div>
                    <div className="bg-slate-900/80 border border-slate-800 px-3 py-2 rounded-lg">
                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Link Margin</div>
                        <div className={`text-xl font-mono ${linkMargin > 5 ? 'text-green-500' : 'text-red-500'}`}>{linkMargin.toFixed(1)} <span className="text-xs text-slate-500 italic font-normal">dB</span></div>
                    </div>
                </div>

                <div className="absolute bottom-4 right-4 bg-slate-900/80 border border-slate-800 px-3 py-2 rounded-lg text-right">
                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Amp Temp</div>
                    <div className={`text-xl font-mono ${temperature > 80 ? 'text-red-500 animate-pulse' : 'text-orange-400'}`}>{temperature.toFixed(1)}°C</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
                <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Physics Hint: Doppler Compensation</h4>
                    <p className="text-[10px] text-slate-500 leading-relaxed italic">
                      "As the CubeSat approaches, the frequency shifts UP. As it leaves, it shifts DOWN. Keep your offset matched to the target Doppler to maintain the link."
                    </p>
                </div>
                <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Operational Hint: Thermal Throttling</h4>
                    <p className="text-[10px] text-slate-500 leading-relaxed italic">
                      "Higher TX Power and LNA Gain improve the Link Margin but generate massive heat. If the amps hit 90°C, the safety interlock will cut the downlink."
                    </p>
                </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div className="flex flex-col gap-6 bg-slate-950/50 p-8 rounded-2xl border border-slate-800 h-fit">
             <h3 className="text-sm font-black text-white uppercase tracking-tighter border-b border-slate-800 pb-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                Station Controls
             </h3>
             
             <div className="space-y-8">
                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-3">
                      <span>Frequency Offset (kHz)</span>
                      <span className="text-blue-400 font-mono">{freqOffset > 0 ? '+' : ''}{freqOffset.toFixed(1)}</span>
                   </div>
                   <input 
                    type="range" min="-20" max="20" step="0.1" 
                    value={freqOffset} onChange={(e) => setFreqOffset(parseFloat(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                   <div className="flex justify-between text-[8px] text-slate-600 mt-2 font-bold">
                      <span>-20kHz</span>
                      <span>CENTER</span>
                      <span>+20kHz</span>
                   </div>
                </div>

                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-3">
                      <span>TX Power (Watts)</span>
                      <span className="text-blue-400 font-mono">{txPower}W</span>
                   </div>
                   <input 
                    type="range" min="1" max="50" step="1" 
                    value={txPower} onChange={(e) => setTxPower(parseInt(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>

                <div>
                   <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-3">
                      <span>LNA Receive Gain (dB)</span>
                      <span className="text-blue-400 font-mono">{lnaGain}dB</span>
                   </div>
                   <input 
                    type="range" min="0" max="40" step="1" 
                    value={lnaGain} onChange={(e) => setLnaGain(parseInt(e.target.value))}
                    disabled={isSuccess}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />
                </div>
             </div>

             <div className="pt-6 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-4 tracking-widest text-center">System Requirements</div>
                <div className="grid grid-cols-2 gap-3">
                    <div className={`p-3 rounded-xl border text-center transition-all ${linkMargin >= 5 ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                        <div className="text-[8px] font-black uppercase">Margin</div>
                        <div className="text-sm font-bold">{linkMargin >= 5 ? 'OK' : 'FAIL'}</div>
                    </div>
                    <div className={`p-3 rounded-xl border text-center transition-all ${temperature < 90 ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-red-500/10 border-red-500 text-red-500'}`}>
                        <div className="text-[8px] font-black uppercase">Thermal</div>
                        <div className="text-sm font-bold">{temperature < 90 ? 'SAFE' : 'LIMIT'}</div>
                    </div>
                </div>
             </div>

             <div className="mt-4 p-4 bg-slate-900 rounded-xl border border-slate-800 font-mono text-[9px] text-slate-500">
                <div className="text-blue-400 font-bold mb-1 uppercase">Link Budget Equation:</div>
                P_rx = P_tx + G_tx - L_p - L_t + G_rx
                <br/>
                <span className="text-slate-600 italic">Target: P_rx &gt; Sensitivity + 5dB</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SatLinkPuzzle;