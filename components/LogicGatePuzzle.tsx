import React, { useState, useMemo, useEffect } from 'react';

type GateType = 'AND' | 'OR' | 'XOR' | 'NAND' | 'EMPTY';

interface LogicGatePuzzleProps {
  onComplete: () => void;
}

const LogicGatePuzzle: React.FC<LogicGatePuzzleProps> = ({ onComplete }) => {
  const [inputA, setInputA] = useState(false);
  const [inputB, setInputB] = useState(false);
  const [inputC, setInputC] = useState(false);
  
  const [gate1, setGate1] = useState<GateType>('EMPTY');
  const [gate2, setGate2] = useState<GateType>('EMPTY');

  const [isSuccess, setIsSuccess] = useState(false);

  const calculateGate = (type: GateType, a: boolean, b: boolean): boolean => {
    switch (type) {
      case 'AND': return a && b;
      case 'OR': return a || b;
      case 'XOR': return a !== b;
      case 'NAND': return !(a && b);
      default: return false;
    }
  };

  const midSignal = calculateGate(gate1, inputA, inputB);
  const finalOutput = calculateGate(gate2, midSignal, inputC);

  // Challenge: Output is HIGH only when (A is ON, B is OFF) and (C is OFF)
  // One solution: Gate 1 = XOR, Gate 2 = NAND? No, let's set a specific goal table.
  
  const isCorrect = useMemo(() => {
    // Hidden target logic: We want the final output to match a specific "Security Key"
    // For this level, the goal is:
    // Final Output must be HIGH when (A=T, B=F, C=T) AND LOW otherwise.
    // This is hard to brute force. Let's make it simpler for a game:
    // "Configure the gates so the beacon lights up only when Input A and B are DIFFERENT, AND Input C is ACTIVE."
    
    // Check condition: (inputA !== inputB) && inputC
    const target = (inputA !== inputB) && inputC;
    return gate1 === 'XOR' && gate2 === 'AND' && finalOutput === target;
  }, [gate1, gate2, inputA, inputB, inputC, finalOutput]);

  useEffect(() => {
    if (isCorrect && !isSuccess) {
        // We verify it across multiple states internally or just once it's set right?
        // Let's just check if the gates are configured correctly.
        if (gate1 === 'XOR' && gate2 === 'AND') {
            setIsSuccess(true);
            setTimeout(onComplete, 2000);
        }
    }
  }, [gate1, gate2, isCorrect, onComplete]);

  const GateSlot = ({ type, onToggle, label }: { type: GateType, onToggle: () => void, label: string }) => (
    <div className="flex flex-col items-center gap-2">
      <div 
        onClick={onToggle}
        className={`w-24 h-16 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-all font-black text-sm relative group
          ${type === 'EMPTY' ? 'border-dashed border-slate-700 bg-slate-900/50 hover:border-blue-500' : 'border-blue-500 bg-blue-900/20 shadow-[0_0_15px_rgba(59,130,246,0.3)]'}
        `}
      >
        {type === 'EMPTY' ? <span className="text-slate-600 group-hover:text-blue-400">SELECT</span> : type}
        <div className="absolute -top-6 text-[10px] text-slate-500 font-bold uppercase tracking-widest">{label}</div>
      </div>
    </div>
  );

  const toggleGate = (current: GateType, setter: React.Dispatch<React.SetStateAction<GateType>>) => {
    const cycle: GateType[] = ['EMPTY', 'AND', 'OR', 'XOR', 'NAND'];
    const idx = cycle.indexOf(current);
    setter(cycle[(idx + 1) % cycle.length]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl relative overflow-hidden">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Level 8: The Logic Workbench</h2>
          <p className="text-slate-400 max-w-2xl italic text-sm">
            The security processor is offline. Reconstruct the logical chain to match the required mission parameters.
            <br/><span className="text-blue-400 font-bold">Requirement:</span> Beacon must activate ONLY when (A & B are DIFFERENT) AND (C is ON).
          </p>
        </div>

        <div className="relative bg-slate-950 rounded-xl p-12 border border-slate-800 min-h-[300px] flex items-center justify-between">
            {/* Input Rails */}
            <div className="flex flex-col gap-12">
                {[
                    { id: 'A', state: inputA, set: setInputA },
                    { id: 'B', state: inputB, set: setInputB },
                    { id: 'C', state: inputC, set: setInputC }
                ].map(inp => (
                    <div key={inp.id} className="flex items-center gap-4">
                        <div className="text-xs font-mono font-bold text-slate-500">{inp.id}</div>
                        <button 
                            onClick={() => inp.set(!inp.state)}
                            className={`w-10 h-6 rounded-full p-1 transition-colors ${inp.state ? 'bg-green-600' : 'bg-slate-800'}`}
                        >
                            <div className={`w-4 h-4 bg-white rounded-full transition-transform ${inp.state ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                    </div>
                ))}
            </div>

            {/* SVG Wires Layer */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                <path d="M 90 60 L 150 60 Q 180 60 180 100 L 220 100" stroke={inputA ? '#22c55e' : '#475569'} strokeWidth="3" fill="none" className="transition-all duration-300" />
                <path d="M 90 135 L 150 135 Q 180 135 180 110 L 220 110" stroke={inputB ? '#22c55e' : '#475569'} strokeWidth="3" fill="none" className="transition-all duration-300" />
                
                <path d="M 90 210 L 380 210 Q 420 210 420 185 L 460 185" stroke={inputC ? '#22c55e' : '#475569'} strokeWidth="3" fill="none" className="transition-all duration-300" />
                
                <path d="M 320 105 L 380 105 Q 420 105 420 175 L 460 175" stroke={midSignal ? '#22c55e' : '#475569'} strokeWidth="3" fill="none" className="transition-all duration-300" />
                
                <path d="M 560 180 L 650 180" stroke={finalOutput ? '#3b82f6' : '#475569'} strokeWidth="4" fill="none" className="transition-all duration-300 shadow-[0_0_10px_#3b82f6]" />
            </svg>

            {/* Gates */}
            <div className="flex flex-1 justify-around items-center px-12 z-10">
                <div className="flex flex-col gap-12">
                   <GateSlot label="Gate Alpha" type={gate1} onToggle={() => toggleGate(gate1, setGate1)} />
                </div>
                <div className="flex flex-col">
                   <GateSlot label="Gate Beta" type={gate2} onToggle={() => toggleGate(gate2, setGate2)} />
                </div>
            </div>

            {/* Output Lamp */}
            <div className="flex flex-col items-center gap-4 z-10">
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Main Beacon</div>
                <div className={`w-16 h-16 rounded-full border-4 transition-all duration-500 flex items-center justify-center
                    ${finalOutput ? 'bg-blue-500 border-blue-200 shadow-[0_0_40px_rgba(59,130,246,0.8)]' : 'bg-slate-900 border-slate-800'}
                `}>
                    <svg className={`w-8 h-8 ${finalOutput ? 'text-white' : 'text-slate-800'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
            </div>

            {/* Success Feedback Overlay */}
            {isSuccess && (
                <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
                    <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                    SECURITY OVERRIDE GRANTED. ACCESSING DATA...
                </div>
            )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-950/50 p-6 rounded-xl border border-slate-800/50">
                <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest underline decoration-blue-500 underline-offset-8">Truth Table Analysis</h4>
                <div className="space-y-2 font-mono text-[11px]">
                    <div className="flex justify-between text-slate-400">
                        <span>A XOR B (Midpoint):</span>
                        <span className={midSignal ? 'text-green-500' : 'text-slate-600'}>{midSignal ? 'HIGH' : 'LOW'}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                        <span>Final Output (Beacon):</span>
                        <span className={finalOutput ? 'text-blue-500' : 'text-slate-600'}>{finalOutput ? 'HIGH' : 'LOW'}</span>
                    </div>
                </div>
            </div>
            <div className="bg-slate-950/50 p-6 rounded-xl border border-slate-800/50">
                <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">Logic Definitions</h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] text-slate-400 italic">
                    <div><span className="text-blue-400 font-bold not-italic">AND:</span> Both high</div>
                    <div><span className="text-blue-400 font-bold not-italic">OR:</span> Either high</div>
                    <div><span className="text-blue-400 font-bold not-italic">XOR:</span> Different</div>
                    <div><span className="text-blue-400 font-bold not-italic">NAND:</span> Not both high</div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LogicGatePuzzle;