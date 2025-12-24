
import React, { useState } from 'react';

interface LoginSelectionProps {
  onLogin: (username: string) => void;
  onGoogleLogin: () => void;
  onBack: () => void;
}

const LoginSelection: React.FC<LoginSelectionProps> = ({ onLogin, onGoogleLogin, onBack }) => {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setLoading(true);
      try {
        await onLogin(username.trim());
      } catch (err) {
        console.error("Login Error:", err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleClick = async () => {
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      console.error("Google Login Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/5 blur-[120px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 md:p-14 shadow-2xl relative animate-in fade-in zoom-in duration-500">
        <button 
          onClick={onBack} 
          className="absolute top-8 left-8 text-slate-500 hover:text-white transition-all hover:scale-110"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="text-center mb-8">
          <div className="inline-block px-3 py-1 mb-6 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em]">
            Identity Verification
          </div>
          <h2 className="text-4xl font-black text-white mb-4 tracking-tighter uppercase leading-none">
            Secure <span className="text-blue-500">Portal</span>
          </h2>
          <p className="text-slate-500 text-sm font-medium px-4">
            Choose your authentication method to synchronize with the iCreate network.
          </p>
        </div>

        <div className="space-y-6">
          {/* Google Login Button */}
          <button
            onClick={handleGoogleClick}
            disabled={loading}
            className="w-full flex items-center justify-center gap-4 bg-white hover:bg-slate-100 text-slate-950 font-black py-5 rounded-2xl transition-all shadow-xl shadow-white/5 uppercase tracking-widest active:scale-[0.98] disabled:opacity-50"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-4 py-2">
            <div className="h-px flex-1 bg-slate-800"></div>
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">OR</span>
            <div className="h-px flex-1 bg-slate-800"></div>
          </div>

          {/* Manual Logic Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative group">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4 px-2">
                User Credential
              </label>
              <div className="relative">
                 <input
                  autoFocus
                  type="text"
                  placeholder="Callsign / Gmail ID..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-5 px-8 text-white text-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-inner group-hover:border-slate-700 disabled:opacity-50"
                />
                <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-700 font-mono text-xs pointer-events-none select-none">
                  VERIFY_ID
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !username.trim()}
              className="group relative w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-blue-900/20 uppercase tracking-[0.3em] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Authorizing...
                  </>
                ) : (
                  <>
                    Authorize Session
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-600 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>
          </form>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex justify-between items-center px-2">
           <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Systems Online</span>
           </div>
           <span className="text-[9px] font-mono text-slate-700">NODE_AUTH_V3.2</span>
        </div>
      </div>
    </div>
  );
};

export default LoginSelection;
