
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import { ClubLogo } from './WelcomeScreen';
import Certificate from './Certificate';
import { ClubStats, User } from '../types';

interface VerifyCertificateProps {
  onBack: () => void;
  clubStats: ClubStats;
}

const VerifyCertificate: React.FC<VerifyCertificateProps> = ({ onBack, clubStats }) => {
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFullCert, setShowFullCert] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certId.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const q = query(
        collection(db, "issued_certificates"), 
        where("certificateNumber", "==", certId.trim().toUpperCase())
      );
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const data = snapshot.docs[0].data();
        setResult(data);
      } else {
        setError("Verification Failed: No corresponding entry was found in the official registry.");
      }
    } catch (err) {
      console.error(err);
      setError("System Unavailable: Unable to establish a secure link with the verification authority.");
    } finally {
      setLoading(false);
    }
  };

  // Construct a shadow user to feed the Certificate component for preview
  const shadowUser: User | undefined = result ? {
    username: result.regNumber,
    type: 'student',
    registration: {
        name: result.recipientName,
        regNumber: result.regNumber,
        batch: "N/A",
        phoneNumber: "N/A",
        gender: "N/A",
        timestamp: Date.now(),
        certificateIssued: true,
        certificateNumber: result.certificateNumber,
        certificateConfig: result.customConfig
    }
  } : undefined;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 md:p-8 relative overflow-hidden">
      
      {showFullCert && shadowUser && (
        <Certificate 
          user={shadowUser}
          clubStats={clubStats}
          onClose={() => setShowFullCert(false)}
          canEdit={false}
        />
      )}

      {/* Refined Background Elements */}
      <div className="absolute top-0 left-0 w-full h-2 bg-[#1e293b]"></div>
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#1e293b 2px, transparent 2px)', backgroundSize: '32px 32px' }}></div>
      
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-[2rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] relative overflow-hidden flex flex-col">
        {/* Header Branding */}
        <div className="bg-slate-50 border-b border-slate-100 p-8 md:p-12 text-center relative">
          <button 
            onClick={onBack} 
            className="absolute top-8 left-8 text-slate-400 hover:text-slate-900 transition-colors flex items-center gap-2 group"
          >
            <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Back</span>
          </button>

          <div className="flex justify-center mb-6">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
               <ClubLogo size="sm" />
            </div>
          </div>
          
          <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tighter uppercase leading-none">
            Official <span className="text-blue-700">Verification</span>
          </h2>
          <p className="text-slate-500 text-sm font-medium px-4 max-w-sm mx-auto">
            Authorized registry for the authentication of iCreate Digital Credentials and Technical Recognitions.
          </p>
        </div>

        <div className="p-8 md:p-12 space-y-10 flex-1">
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="space-y-3">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">
                Credential Identifier (Serial ID)
              </label>
              <div className="relative group">
                <input
                  autoFocus
                  type="text"
                  placeholder="IC/2025/CERT/XXXXX"
                  value={certId}
                  onChange={(e) => setCertId(e.target.value)}
                  disabled={loading}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-5 px-6 text-slate-900 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder:text-slate-300 uppercase shadow-inner"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !certId.trim()}
              className="w-full bg-[#1e293b] hover:bg-[#0f172a] text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-slate-200 uppercase tracking-[0.2em] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  Validate Credential
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-6 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-4 text-red-700"
              >
                <div className="p-2 bg-white rounded-full shadow-sm text-red-500">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest">{error}</div>
              </motion.div>
            )}

            {result && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border-2 border-slate-900 rounded-[2.5rem] p-1 shadow-2xl relative overflow-hidden"
              >
                <div className="bg-slate-900 text-white p-6 md:p-10 rounded-[2.3rem] flex flex-col gap-8">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,1)] animate-pulse"></div>
                        <span className="text-xs font-black uppercase tracking-[0.2em] text-green-400">Authenticated</span>
                      </div>
                    </div>
                    <div className="text-right">
                       <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Serial Number</div>
                       <div className="text-xs font-mono font-bold text-white">{result.certificateNumber}</div>
                    </div>
                  </div>

                  <div>
                     <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Primary Beneficiary</div>
                     <div className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter leading-none">{result.recipientName}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 border-t border-white/5 pt-8">
                    <div>
                      <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Registration No.</div>
                      <div className="text-sm font-mono text-slate-200 font-bold">{result.regNumber}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Effective Date</div>
                      <div className="text-sm font-mono text-slate-200 font-bold uppercase">
                        {result.issuedAt?.toDate ? result.issuedAt.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Archive Mode'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6 pt-8 border-t border-white/5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Technical Recognition</div>
                        <div className="text-sm font-black text-blue-400 uppercase tracking-tight leading-tight">{result.eventName || 'InnoQuest Technical Sequence'}</div>
                      </div>
                      <div>
                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Award Classification</div>
                        <div className="text-sm font-black text-white uppercase tracking-widest">{result.awardType}</div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6 pt-4">
                       <div>
                          <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Issuing Authority</div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">{result.organization || 'iCreate Society • VIT Bhopal'}</div>
                       </div>
                       <button 
                        onClick={() => setShowFullCert(true)}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 transition-all active:scale-95 shadow-xl shadow-blue-900/40"
                       >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                         View Digital Certificate
                       </button>
                    </div>
                  </div>
                </div>
                
                {/* Decorative Seal */}
                <div className="absolute -bottom-6 -right-6 w-32 h-32 text-white/5 pointer-events-none rotate-12">
                   <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="bg-slate-50 border-t border-slate-100 p-8 flex justify-between items-center px-12">
           <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Public Registry Access</span>
           </div>
           <span className="text-[9px] font-mono text-slate-400 tracking-tighter">REF_PROTOCOL_SECURE_NODE</span>
        </div>
      </div>
      
      {/* Formal Footer */}
      <div className="fixed bottom-8 left-0 w-full text-center">
         <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">© {new Date().getFullYear()} iCreate • Technical Excellence Verified</p>
      </div>
    </div>
  );
};

export default VerifyCertificate;
