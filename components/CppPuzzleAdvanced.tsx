import React, { useState } from 'react';

interface CppPuzzleAdvancedProps {
  onComplete: () => void;
}

const CppPuzzleAdvanced: React.FC<CppPuzzleAdvancedProps> = ({ onComplete }) => {
  const [upperInput, setUpperInput] = useState('');
  const [lowerInput, setLowerInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'compiling' | 'success' | 'error'>('idle');
  const [terminalLines, setTerminalLines] = useState<string[]>(['[SYSTEM] Initializing Actuator Diagnostics...', '[SYSTEM] Target: Brushless-ESC-Module-02']);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'success' || status === 'compiling') return;
    
    setStatus('compiling');
    setTerminalLines(prev => [...prev, '> g++ actuator_safety.cpp -o safety_ctrl.bin', '[WAIT] Running safety stress-test...', '[WAIT] Injecting out-of-bounds signals: {-50, 300}...']);
    
    setTimeout(() => {
      // The answer is 255 for upper and 0 for lower
      const isUpperCorrect = upperInput.trim() === '255';
      const isLowerCorrect = lowerInput.trim() === '0';

      if (isUpperCorrect && isLowerCorrect) {
        setStatus('success');
        setTerminalLines(prev => [...prev, '[OK] Input -50 clamped to 0.', '[OK] Input 300 clamped to 255.', '[SUCCESS] Actuator integrity verified. Logic nominal.']);
        setTimeout(onComplete, 3000);
      } else {
        setStatus('error');
        if (!isUpperCorrect && !isLowerCorrect) {
          setTerminalLines(prev => [...prev, '[CRITICAL] PWM range violation. Logic failed both boundaries.']);
        } else if (!isUpperCorrect) {
          setTerminalLines(prev => [...prev, '[ERROR] Upper boundary failure: Motor burnout risk detected.']);
        } else {
          setTerminalLines(prev => [...prev, '[ERROR] Lower boundary failure: Negative voltage feed detected.']);
        }
        setTerminalLines(prev => [...prev, '[SYSTEM] Emergency Stop triggered. Patch rejected.']);
        setTimeout(() => setStatus('idle'), 2000);
      }
    }, 1800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-700 relative">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl relative overflow-hidden">
        
        {status === 'success' && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
            <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
            </svg>
            LEVEL VERIFIED. ACTUATOR SAFE.
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Level 2: Actuator Safety Protocol</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            The drone's ESC is receiving erratic control signals. You must implement a <span className="underline decoration-blue-500 font-bold text-slate-200">Clamping Function</span>. 
            <br/>Ensure the duty cycle never exceeds the <span className="text-blue-400 font-bold italic">Max PWM (255)</span> and never drops below <span className="text-red-400 font-mono">0</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden font-mono shadow-inner">
            <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">actuator_safety.cpp</span>
            </div>
            <div className="p-6 space-y-2">
<pre className="text-sm leading-relaxed">
<span className="text-blue-400">int</span> <span className="text-yellow-400">clamp_signal</span>(<span className="text-blue-400">int</span> raw) {`
    `}
    <span className="text-purple-400">if</span> (raw &gt;
</pre>
              <div className="pl-8 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={3}
                  value={upperInput}
                  onChange={(e) => setUpperInput(e.target.value)}
                  disabled={status === 'compiling' || status === 'success'}
                  className={`w-14 bg-slate-900 border ${status === 'error' && upperInput !== '255' ? 'border-red-500' : 'border-slate-700'} focus:border-blue-500 outline-none rounded px-2 py-1 text-orange-400 font-bold text-center transition-all`}
                  placeholder="?"
                />
                <span className="text-purple-400">) return </span>
                <span className="text-orange-400">{upperInput || '?'}</span>;
              </div>
<pre className="text-sm leading-relaxed">
    <span className="text-purple-400">if</span> (raw &lt;
</pre>
              <div className="pl-8 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={3}
                  value={lowerInput}
                  onChange={(e) => setLowerInput(e.target.value)}
                  disabled={status === 'compiling' || status === 'success'}
                  className={`w-14 bg-slate-900 border ${status === 'error' && lowerInput !== '0' ? 'border-red-500' : 'border-slate-700'} focus:border-blue-500 outline-none rounded px-2 py-1 text-green-400 font-bold text-center transition-all`}
                  placeholder="?"
                />
                <span className="text-purple-400">) return </span>
                <span className="text-green-400">{lowerInput || '?'}</span>;
              </div>
<pre className="text-sm leading-relaxed pl-4">
<span className="text-purple-400">return</span> raw;
</pre>
<pre className="text-sm leading-relaxed">
{`}`}
</pre>
            </div>
            
            <div className="p-4 bg-slate-900/50">
              <button
                onClick={handleSubmit}
                disabled={!upperInput || !lowerInput || status === 'compiling' || status === 'success'}
                className={`w-full py-3 rounded-lg font-black uppercase tracking-widest text-xs transition-all
                  ${status === 'success' ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'}
                  disabled:opacity-50
                `}
              >
                {status === 'compiling' ? 'Running Tests...' : status === 'success' ? 'Logic Secure' : 'Run Stress Test'}
              </button>
            </div>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[11px] h-[320px] flex flex-col shadow-inner">
            <div className="text-slate-600 mb-2 border-b border-slate-900 pb-1 uppercase tracking-tighter flex justify-between">
              <span>Safety Debug Monitor</span>
              <span className="animate-pulse">● FEED</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
              {terminalLines.map((line, idx) => (
                <div key={idx} className={
                  line.startsWith('[OK]') ? 'text-green-500' : 
                  line.startsWith('[ERROR]') ? 'text-red-500' : 
                  line.startsWith('[SUCCESS]') ? 'text-blue-400 font-bold' :
                  line.startsWith('>') ? 'text-slate-300' : 'text-slate-500'
                }>
                  {line}
                </div>
              ))}
              {status === 'compiling' && <div className="text-blue-500 animate-pulse">_</div>}
            </div>
          </div>
        </div>

        <div className="mt-8 p-6 bg-slate-950/50 rounded-xl border border-slate-800/50">
            <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">Actuator Specs</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[11px]">
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">RANGE CLAMPING</div>
                    <p className="text-slate-500 leading-relaxed italic">Clamping prevents the actuator from being driven beyond its physical mechanical limits, which usually causes coil overheating.</p>
                </div>
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">PWM RESOLUTION</div>
                    <p className="text-slate-500 leading-relaxed italic">The Electronic Speed Controller (ESC) operates on an 8-bit resolution, meaning the range is exactly 0 to 255.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CppPuzzleAdvanced;