import React, { useState, useMemo } from 'react';
import { GoogleGenAI } from "@google/genai";

interface SystemArchitectPuzzleProps {
  onComplete: () => void;
}

interface Component {
  id: string;
  name: string;
  cost: number;
  power: number; // 1-10 (10 is high)
  spec: number; // Precision or Range (1-10)
  desc: string;
}

const MCUs: Component[] = [
  { id: 'esp32', name: 'ESP32-S3', cost: 7.50, power: 8, spec: 6, desc: 'Dual-core, integrated WiFi/BLE. Power hungry.' },
  { id: 'stm32', name: 'STM32L4', cost: 4.25, power: 2, spec: 9, desc: 'Ultra-low power ARM. High precision ADC.' },
  { id: 'atmega', name: 'ATmega328P', cost: 2.10, power: 4, spec: 4, desc: 'Classic 8-bit. Limited processing power.' },
];

const SENSORS: Component[] = [
  { id: 'mlx', name: 'MLX90614 (IR)', cost: 14.80, power: 5, spec: 10, desc: 'High precision medical thermal sensor.' },
  { id: 'lm35', name: 'LM35 Analog', cost: 1.20, power: 2, spec: 3, desc: 'Cheap, noisy, needs heavy filtering.' },
  { id: 'dht22', name: 'DHT22 Digital', cost: 4.50, power: 4, spec: 6, desc: 'Mid-range. Slower response time.' },
];

const WIRELESS: Component[] = [
  { id: 'lora', name: 'LoRa E32', cost: 11.20, power: 3, spec: 10, desc: 'Long range (km), low bandwidth.' },
  { id: 'hc05', name: 'HC-05 BT', cost: 3.80, power: 6, spec: 3, desc: 'Short range (~10m). Easy setup.' },
  { id: 'nrf24', name: 'nRF24L01+', cost: 1.50, power: 4, spec: 7, desc: 'Balanced range (~100m) and cost.' },
];

const SystemArchitectPuzzle: React.FC<SystemArchitectPuzzleProps> = ({ onComplete }) => {
  const [selectedMcu, setSelectedMcu] = useState<Component | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<Component | null>(null);
  const [selectedWireless, setSelectedWireless] = useState<Component | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const budgetLimit = 25.00;

  const stats = useMemo(() => {
    const totalCost = (selectedMcu?.cost || 0) + (selectedSensor?.cost || 0) + (selectedWireless?.cost || 0);
    const avgPrecision = (selectedMcu?.spec || 0) + (selectedSensor?.spec || 0); // Out of 20
    const totalPower = (selectedMcu?.power || 0) + (selectedSensor?.power || 0) + (selectedWireless?.power || 0); // Lower is better
    const totalRange = (selectedWireless?.spec || 0); // Out of 10

    return { totalCost, avgPrecision, totalPower, totalRange };
  }, [selectedMcu, selectedSensor, selectedWireless]);

  const requirementsMet = 
    stats.totalCost <= budgetLimit &&
    stats.avgPrecision >= 14 &&
    stats.totalPower <= 12 &&
    stats.totalRange >= 6;

  const handleDesignReview = async () => {
    if (!requirementsMet) return;
    setIsReviewing(true);
    
    try {
      const apiKey = typeof process !== 'undefined' ? process.env.API_KEY : '';
      const ai = new GoogleGenAI({ apiKey: apiKey || '' });
      const prompt = `Review this engineering system architecture for a "Smart Medical Thermal Monitor":
      MCU: ${selectedMcu?.name}
      Sensor: ${selectedSensor?.name}
      Wireless: ${selectedWireless?.name}
      Total Cost: $${stats.totalCost.toFixed(2)}
      
      Provide a very short (max 2 sentences) senior engineer sign-off. Be professional and encouraging.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      setAiFeedback(response.text || "Design verified. The component synergy looks optimal for industrial deployment.");
      setIsSuccess(true);
      setTimeout(onComplete, 4000);
    } catch (err) {
      console.error("AI Review Interface Failure:", err);
      setAiFeedback("Design verified. The component synergy looks optimal for industrial deployment.");
      setIsSuccess(true);
      setTimeout(onComplete, 4000);
    } finally {
      setIsReviewing(false);
    }
  };

  const Gauge = ({ label, current, target, unit, inverse = false }: any) => {
    const isMet = inverse ? current <= target : current >= target;
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
          <span className="text-slate-500">{label}</span>
          <span className={isMet ? 'text-green-500' : 'text-red-500'}>{current}{unit} / {target}{unit}</span>
        </div>
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-500 ${isMet ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ width: `${Math.min(100, (current / (target * 1.5)) * 100)}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-0 bg-green-600/95 flex flex-col items-center justify-center z-[200] animate-in fade-in duration-500 p-12 text-center">
             <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-8 animate-bounce">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             </div>
             <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Architecture Approved</h2>
             <p className="text-green-100 text-xl font-medium max-w-2xl italic leading-relaxed">
               "{aiFeedback}"
             </p>
             <div className="mt-12 text-white/50 text-xs font-black uppercase tracking-[0.3em] animate-pulse">Finalizing Quest Sequence...</div>
          </div>
        )}

        <div className="mb-10 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Level 10: The System Architect</h2>
            <p className="text-slate-400 text-sm italic max-w-2xl leading-relaxed">
              <span className="text-blue-500 font-bold">PROJECT:</span> Smart Medical Thermal Scanner. <br/>
              Select a balanced component stack. You must meet the <span className="text-green-500">Technical Specs</span> while staying under the <span className="text-red-500">BOM Budget</span>.
            </p>
          </div>
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total BOM Cost</div>
             <div className={`text-4xl font-mono font-black ${stats.totalCost > budgetLimit ? 'text-red-500 animate-pulse' : 'text-blue-500'}`}>
               ${stats.totalCost.toFixed(2)}
             </div>
             <div className="text-[9px] text-slate-600 font-bold uppercase mt-1">Limit: $25.00</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Component Selection Columns */}
          <div className="lg:col-span-3 space-y-8">
             <section className="space-y-4">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] px-2">1. Microcontroller Unit (MCU)</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {MCUs.map(m => (
                    <button 
                      key={m.id}
                      onClick={() => setSelectedMcu(m)}
                      className={`p-5 rounded-2xl border-2 text-left transition-all ${selectedMcu?.id === m.id ? 'bg-blue-600/10 border-blue-500 shadow-xl' : 'bg-slate-950 border-slate-800 hover:border-slate-600'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-black text-white text-xs uppercase">{m.name}</span>
                        <span className="text-blue-400 font-mono text-[10px]">${m.cost.toFixed(2)}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed mb-3">{m.desc}</p>
                      <div className="flex gap-2">
                         <div className="px-2 py-0.5 bg-slate-900 rounded text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Power: {m.power}/10</div>
                         <div className="px-2 py-0.5 bg-slate-900 rounded text-[8px] font-bold text-slate-400 uppercase tracking-tighter">ADC: {m.spec}/10</div>
                      </div>
                    </button>
                  ))}
                </div>
             </section>

             <section className="space-y-4">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] px-2">2. Sensory Acquisition</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SENSORS.map(s => (
                    <button 
                      key={s.id}
                      onClick={() => setSelectedSensor(s)}
                      className={`p-5 rounded-2xl border-2 text-left transition-all ${selectedSensor?.id === s.id ? 'bg-blue-600/10 border-blue-500 shadow-xl' : 'bg-slate-950 border-slate-800 hover:border-slate-600'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-black text-white text-xs uppercase">{s.name}</span>
                        <span className="text-blue-400 font-mono text-[10px]">${s.cost.toFixed(2)}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed mb-3">{s.desc}</p>
                      <div className="flex gap-2">
                         <div className="px-2 py-0.5 bg-slate-900 rounded text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Prec: {s.spec}/10</div>
                      </div>
                    </button>
                  ))}
                </div>
             </section>

             <section className="space-y-4">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] px-2">3. Wireless Link Protocol</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {WIRELESS.map(w => (
                    <button 
                      key={w.id}
                      onClick={() => setSelectedWireless(w)}
                      className={`p-5 rounded-2xl border-2 text-left transition-all ${selectedWireless?.id === w.id ? 'bg-blue-600/10 border-blue-500 shadow-xl' : 'bg-slate-950 border-slate-800 hover:border-slate-600'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-black text-white text-xs uppercase">{w.name}</span>
                        <span className="text-blue-400 font-mono text-[10px]">${w.cost.toFixed(2)}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed mb-3">{w.desc}</p>
                      <div className="flex gap-2">
                         <div className="px-2 py-0.5 bg-slate-900 rounded text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Range: {w.spec}/10</div>
                      </div>
                    </button>
                  ))}
                </div>
             </section>
          </div>

          {/* Status Panel */}
          <div className="flex flex-col gap-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800 h-fit sticky top-24">
             <h3 className="text-sm font-black text-white uppercase tracking-tighter border-b border-slate-800 pb-4">Real-time Validation</h3>
             
             <div className="space-y-6">
                <Gauge label="Combined Precision" current={stats.avgPrecision} target={14} unit="" />
                <Gauge label="Power Consumption" current={stats.totalPower} target={12} unit="" inverse />
                <Gauge label="Signal Range" current={stats.totalRange} target={6} unit="" />
             </div>

             <div className="pt-6 border-t border-slate-800">
                <div className="text-[9px] font-black text-slate-600 uppercase mb-3">Architecture Compliance</div>
                <ul className="space-y-2 text-[10px] font-bold">
                  <li className={`flex items-center gap-2 ${stats.totalCost <= budgetLimit ? 'text-green-500' : 'text-red-500'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${stats.totalCost <= budgetLimit ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    BUDGETARY LIMITS
                  </li>
                  <li className={`flex items-center gap-2 ${stats.avgPrecision >= 14 ? 'text-green-500' : 'text-slate-600'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${stats.avgPrecision >= 14 ? 'bg-green-500' : 'bg-slate-700'}`}></div>
                    MEDICAL PRECISION
                  </li>
                  <li className={`flex items-center gap-2 ${stats.totalPower <= 12 ? 'text-green-500' : 'text-slate-600'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${stats.totalPower <= 12 ? 'bg-green-500' : 'bg-slate-700'}`}></div>
                    BATTERY LIFESPAN
                  </li>
                  <li className={`flex items-center gap-2 ${stats.totalRange >= 6 ? 'text-green-500' : 'text-slate-600'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${stats.totalRange >= 6 ? 'bg-green-500' : 'bg-slate-700'}`}></div>
                    RANGE CONNECTIVITY
                  </li>
                </ul>
             </div>

             <button 
                onClick={handleDesignReview}
                disabled={!requirementsMet || isReviewing}
                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-xl mt-4
                  ${requirementsMet ? 'bg-blue-600 hover:bg-blue-500 text-white animate-pulse' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}
                `}
             >
                {isReviewing ? 'AI Reviewing...' : 'Submit for Design Review'}
             </button>

             <p className="text-[9px] text-slate-600 text-center uppercase font-bold tracking-tighter">Final Verification Required</p>
          </div>
        </div>

        <div className="mt-8 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50 flex flex-col md:flex-row items-center gap-8">
            <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center shrink-0 border border-blue-500/20">
               <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div className="flex-1 space-y-2">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Engineering Masterclass: Trade-offs</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed italic">
                  "Every engineering decision is a trade-off. A high-precision sensor like the MLX is expensive and eats 60% of your budget. To use it, you must compensate by choosing more economical, low-power MCU and Wireless modules. If you go too cheap on the MCU (ATmega), you might lose the ADC precision required by the sensor."
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default SystemArchitectPuzzle;