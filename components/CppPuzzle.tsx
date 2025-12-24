import React, { useState, useEffect } from 'react';

interface CppPuzzleProps {
  onComplete: () => void;
}

const CppPuzzle: React.FC<CppPuzzleProps> = ({ onComplete }) => {
  const [limitInput, setLimitInput] = useState('');
  const [operatorInput, setOperatorInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'compiling' | 'success' | 'error'>('idle');
  const [terminalLines, setTerminalLines] = useState<string[]>(['[SYSTEM] Initializing BMS Diagnostic...', '[SYSTEM] Target: LiPo-Bank-Alpha (12 Cells)']);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'success' || status === 'compiling') return;
    
    setStatus('compiling');
    setTerminalLines(prev => [...prev, '> aarch64-linux-gnu-g++ bms_safety.cpp -o bms_fw.bin', '[WAIT] Validating loop logic...', '[WAIT] Checking boundary conditions...']);
    
    setTimeout(() => {
      // The answer is 12 cells and '>' operator
      const isLimitCorrect = limitInput.trim() === '12';
      const isOperatorCorrect = operatorInput.trim() === '>';

      if (isLimitCorrect && isOperatorCorrect) {
        setStatus('success');
        setTerminalLines(prev => [...prev, '[OK] Compilation successful.', '[OK] Patch applied to Safety-Register-0xEF.', '[SUCCESS] Over-voltage protection ACTIVE.']);
        setTimeout(onComplete, 3000);
      } else {
        setStatus('error');
        if (!isLimitCorrect && !isOperatorCorrect) {
          setTerminalLines(prev => [...prev, '[ERROR] Compilation failed: Invalid loop bounds and incorrect logic operator.']);
        } else if (!isLimitCorrect) {
          setTerminalLines(prev => [...prev, '[ERROR] Loop overflow/underflow: Not all 12 cells are being monitored.']);
        } else {
          setTerminalLines(prev => [...prev, '[ERROR] Logic Mismatch: Comparison operator detects wrong voltage state.']);
        }
        setTerminalLines(prev => [...prev, '[SYSTEM] Security lockout engaged. Re-evaluate firmware patch.']);
        setTimeout(() => setStatus('idle'), 2000);
      }
    }, 1800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-700 relative">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl relative overflow-hidden">
        
        {/* Success Feedback Overlay */}
        {status === 'success' && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
            <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
            </svg>
            LEVEL VERIFIED. FIRMWARE PATCH DEPLOYED.
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Level 1: BMS Logic Patch</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            The Battery Management System is failing to trigger emergency cutoffs. You must patch the monitoring loop to scan all <span className="underline decoration-blue-500 font-bold text-slate-200">12 battery cells</span>. 
            <br/>If a cell voltage <span className="text-blue-400 font-bold italic">exceeds</span> the 4.2V safety threshold, the function must return <span className="text-red-400 font-mono">false</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Code Editor */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden font-mono shadow-inner">
            <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">bms_safety.cpp</span>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/30"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/30"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/30"></div>
              </div>
            </div>
            <div className="p-6 space-y-2">
<pre className="text-sm leading-relaxed">
<span className="text-blue-400">bool</span> <span className="text-yellow-400">is_pack_safe</span>(<span className="text-blue-400">float</span> cells[]) {`
    `}
    <span className="text-purple-400">for</span> (<span className="text-blue-400">int</span> i = <span className="text-orange-400">0</span>; i &lt;
</pre>
              <div className="pl-8 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={2}
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  disabled={status === 'compiling' || status === 'success'}
                  className={`w-12 bg-slate-900 border ${status === 'error' && limitInput !== '12' ? 'border-red-500' : 'border-slate-700'} focus:border-blue-500 outline-none rounded px-2 py-1 text-orange-400 font-bold text-center transition-all`}
                  placeholder="?"
                />
                <span className="text-purple-400">; i++) {`{`}</span>
              </div>
<pre className="text-sm leading-relaxed pl-8">
<span className="text-purple-400">if</span> (cells[i]
</pre>
              <div className="pl-16 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={1}
                  value={operatorInput}
                  onChange={(e) => setOperatorInput(e.target.value)}
                  disabled={status === 'compiling' || status === 'success'}
                  className={`w-10 bg-slate-900 border ${status === 'error' && operatorInput !== '>' ? 'border-red-500' : 'border-slate-700'} focus:border-blue-500 outline-none rounded px-2 py-1 text-green-400 font-bold text-center transition-all`}
                  placeholder="op"
                />
                <span className="text-orange-400">4.2f</span>) {`{`}
              </div>
<pre className="text-sm leading-relaxed pl-16">
<span className="text-purple-400">return false</span>;
</pre>
<pre className="text-sm leading-relaxed pl-8">
{`}`}
</pre>
<pre className="text-sm leading-relaxed pl-4">
{`}`}
</pre>
<pre className="text-sm leading-relaxed pl-4">
<span className="text-purple-400">return true</span>;
</pre>
<pre className="text-sm leading-relaxed">
{`}`}
</pre>
            </div>
            
            <div className="p-4 bg-slate-900/50">
              <button
                onClick={handleSubmit}
                disabled={!limitInput || !operatorInput || status === 'compiling' || status === 'success'}
                className={`w-full py-3 rounded-lg font-black uppercase tracking-widest text-xs transition-all
                  ${status === 'success' ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'}
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {status === 'compiling' ? 'Building Firmware...' : status === 'success' ? 'Patch Verified' : 'Deploy Firmware Patch'}
              </button>
            </div>
          </div>

          {/* Terminal Output */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[11px] h-[320px] flex flex-col shadow-inner">
            <div className="text-slate-600 mb-2 border-b border-slate-900 pb-1 uppercase tracking-tighter flex justify-between">
              <span>BMS Debug Logs</span>
              <span className="animate-pulse">● LIVE</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
              {terminalLines.map((line, idx) => (
                <div key={idx} className={
                  line.startsWith('[OK]') ? 'text-green-500' : 
                  line.startsWith('[ERROR]') ? 'text-red-500' : 
                  line.startsWith('[SUCCESS]') ? 'text-blue-400 font-bold animate-pulse' :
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
            <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">BMS Logic Reference</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-[11px]">
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">1. ITERATION LIMIT</div>
                    <p className="text-slate-500 leading-relaxed italic">The loop must access every cell in the series. If you skip cells, faulty voltages will go undetected.</p>
                </div>
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">2. SAFETY THRESHOLD</div>
                    <p className="text-slate-500 leading-relaxed italic">Standard LiPo safety cutoff is 4.2V. We are looking for values <span className="not-italic text-blue-400">above</span> this limit.</p>
                </div>
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">3. RETURN LOGIC</div>
                    <p className="text-slate-500 leading-relaxed italic">If the condition in the <code>if</code> block is met, the system identifies a hazard and stops execution immediately.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CppPuzzle;