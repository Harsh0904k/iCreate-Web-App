import React, { useState } from 'react';

interface CipherPuzzleProps {
  onComplete: () => void;
}

const CipherPuzzle: React.FC<CipherPuzzleProps> = ({ onComplete }) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Binary for "iCreate" is: 01101001 01000011 01110010 01100101 01100001 01110100 01100101
  const SOLUTION = "iCreate";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuccess) return;

    if (input.trim().toLowerCase() === SOLUTION.toLowerCase()) {
      setIsSuccess(true);
      setTimeout(onComplete, 2500);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-8 relative overflow-hidden shadow-xl">
      {/* Success Feedback Overlay */}
      {isSuccess && (
        <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
          <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
          </svg>
          LEVEL VERIFIED. ACCESS GRANTED.
        </div>
      )}

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Level 0: The Binary Beacon</h2>
        <p className="text-slate-400">The central mainframe is locked. Decipher the club's signature phrase to proceed.</p>
      </div>

      <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 mb-6">
        <div className="text-blue-500 font-mono text-center mb-6 break-all tracking-widest text-lg">
           01101001 01000011 01110010 01100101 01100001 01110100 01100101
        </div>
        <p className="text-slate-500 text-sm text-center italic">
          "The spark of innovation begins with a capital 'i' followed by a lowercase 'C' and then the soul of the club..."
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-slate-400 text-xs font-bold uppercase mb-2">Access Code</label>
          <input
            disabled={isSuccess}
            type="text"
            className={`w-full bg-slate-800 border ${error ? 'border-red-500 animate-shake' : 'border-slate-700'} rounded-lg py-3 px-4 text-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50`}
            placeholder="Enter deciphered string..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={isSuccess || !input.trim()}
          className={`w-full ${isSuccess ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-500'} text-white font-bold py-3 rounded-lg transition-colors shadow-lg shadow-blue-900/20 uppercase tracking-widest text-xs`}
        >
          {isSuccess ? 'Verified' : 'Verify Credentials'}
        </button>
        {error && <p className="text-red-500 text-center text-sm font-bold animate-pulse uppercase tracking-tighter">ACCESS DENIED: Hash Mismatch</p>}
      </form>
    </div>
  );
};

export default CipherPuzzle;