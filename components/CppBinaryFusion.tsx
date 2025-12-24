import React, { useState } from 'react';

interface CppBinaryFusionProps {
  onComplete: () => void;
}

const CppBinaryFusion: React.FC<CppBinaryFusionProps> = ({ onComplete }) => {
  const [decimalInput, setDecimalInput] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [copyStatus, setCopyStatus] = useState('Copy Code');

  // Solution Logic:
  // chip_id = 0x1A (26)
  // mask = 0x2B (43)
  // result = 26 ^ 43 = 49
  // Binary output from C++ code: 00110001
  // User enters decimal: 49
  const CORRECT_DECIMAL = "49";

  const cppCode = `#include <iostream>
#include <bitset>

int main() {
    // iCreate Secure Core Decryption Logic
    unsigned char chip_id = 0x1A; 
    unsigned char sensor_mask = 0x2B;
    
    unsigned char result = chip_id ^ sensor_mask;
    
    std::cout << "CORE_BIN_STR: " << std::bitset<8>(result) << std::endl;
    return 0;
}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(cppCode);
    setCopyStatus('Copied!');
    setTimeout(() => setCopyStatus('Copy Code'), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (decimalInput.trim() === CORRECT_DECIMAL) {
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             CORE DECRYPTED. ACCESS GRANTED.
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tighter">Level 3: The Compiler Fusion</h2>
          <p className="text-slate-400 text-sm italic max-w-2xl">
            The club's central mainframe has locked its output registers. To retrieve the final access key, you must execute the raw firmware logic on your own machine. 
            <br/><span className="text-blue-400 font-bold underline">Run the code, get the binary string, and convert it back to decimal.</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* C++ Code Snippet */}
          <div className="bg-black rounded-2xl border-2 border-slate-800 overflow-hidden flex flex-col shadow-inner">
            <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex justify-between items-center">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">firmware_core.cpp</span>
               <button 
                onClick={handleCopy}
                className="text-[9px] font-black text-blue-400 uppercase hover:text-white transition-colors"
               >
                 {copyStatus}
               </button>
            </div>
            <pre className="p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed custom-scrollbar">
              {cppCode}
            </pre>
          </div>

          {/* User Input Section */}
          <div className="bg-slate-950/50 p-8 rounded-2xl border border-slate-800 flex flex-col justify-center">
            <div className="mb-8">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">Submission Terminal</h4>
               <p className="text-[11px] text-slate-500 leading-relaxed mb-6">
                 1. Run the code in your C++ IDE.<br/>
                 2. Locate the <span className="text-slate-300 font-mono">CORE_BIN_STR</span> output.<br/>
                 3. Convert that 8-bit binary string into its <span className="text-blue-400 font-bold">Decimal (Base-10)</span> equivalent.<br/>
                 4. Enter the result below.
               </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <label className="block text-[9px] font-black text-slate-600 uppercase mb-2 tracking-[0.2em]">Override Input (Decimal)</label>
                <input 
                  type="text"
                  placeholder="e.g. 128"
                  value={decimalInput}
                  onChange={e => setDecimalInput(e.target.value)}
                  disabled={isSuccess}
                  className={`w-full bg-slate-900 border ${error ? 'border-red-500 animate-shake' : 'border-slate-800'} p-4 rounded-xl text-white text-2xl font-mono outline-none focus:border-blue-500 transition-all`}
                />
              </div>
              <button 
                type="submit"
                disabled={isSuccess || !decimalInput.trim()}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-xl shadow-blue-900/20 active:scale-95"
              >
                {isSuccess ? 'Verified' : 'Execute Override'}
              </button>
              {error && <p className="text-center text-red-500 text-[10px] font-bold uppercase animate-pulse">Error: Register Mismatch</p>}
            </form>
          </div>
        </div>

        {/* Educational Footer */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800/50">
              <div className="text-[9px] font-black text-slate-600 uppercase mb-2">Bitwise XOR (^)</div>
              <p className="text-[10px] text-slate-500 leading-relaxed italic">Compares bits: returns 1 if they are different, 0 if they are same.</p>
           </div>
           <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800/50">
              <div className="text-[9px] font-black text-slate-600 uppercase mb-2">Binary to Decimal</div>
              <p className="text-[10px] text-slate-500 leading-relaxed italic">Multiply each bit by 2 raised to its position (starting from 0 on the right).</p>
           </div>
           <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800/50">
              <div className="text-[9px] font-black text-slate-600 uppercase mb-2">Manual Help</div>
              <p className="text-[10px] text-slate-500 leading-relaxed italic">Positions are: 128, 64, 32, 16, 8, 4, 2, 1. Sum the values where bits are '1'.</p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default CppBinaryFusion;