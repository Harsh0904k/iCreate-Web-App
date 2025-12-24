import React, { useState, useEffect } from 'react';
import { User, RegistrationData, EventConfig, Team, LeaderboardEntry } from '../types';
import { ClubLogo } from './WelcomeScreen';
import { setDoc, doc, deleteDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import Leaderboard from './Leaderboard';

interface StudentDashboardProps {
  user: User;
  eventConfig: EventConfig;
  isInnoquestRegistered: boolean;
  onStartQuest: () => void;
  onInnoquestRegister: () => void;
  onLogout: () => void;
  onRegister: (data: RegistrationData) => void;
  teams: Team[];
  leaderboardEntries: LeaderboardEntry[];
  totalInnoParticipants: number;
  onViewAbout: () => void;
  onViewCouncil: () => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ 
  user, 
  eventConfig, 
  isInnoquestRegistered,
  onStartQuest, 
  onInnoquestRegister,
  onLogout, 
  onRegister,
  teams,
  leaderboardEntries,
  totalInnoParticipants,
  onViewAbout,
  onViewCouncil
}) => {
  const [now, setNow] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<'MISSION' | 'PROFILE'>('MISSION');
  const [isEditing, setIsEditing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [formData, setFormData] = useState({
    name: user.registration?.name || '',
    regNumber: user.registration?.regNumber || '',
    batch: user.registration?.batch || '',
    phoneNumber: user.registration?.phoneNumber || '',
    gender: user.registration?.gender || '',
    requestedTeam: ''
  });

  const [requestStatus, setRequestStatus] = useState<'NONE' | 'PENDING'>('NONE');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user.registration) {
      setFormData(prev => ({
        ...prev,
        name: user.registration!.name,
        regNumber: user.registration!.regNumber,
        batch: user.registration!.batch,
        phoneNumber: user.registration!.phoneNumber,
        gender: user.registration!.gender
      }));
    }
    
    const checkRequest = async () => {
      const reqDoc = await getDoc(doc(db, "team_requests", user.username));
      if (reqDoc.exists()) setRequestStatus('PENDING');
    };
    checkRequest();
  }, [user.registration, user.username]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onRegister({ 
      name: formData.name,
      regNumber: formData.regNumber,
      batch: formData.batch,
      phoneNumber: formData.phoneNumber,
      gender: formData.gender,
      timestamp: Date.now() 
    });

    if (isApplying && formData.requestedTeam) {
      await setDoc(doc(db, "team_requests", user.username), {
        username: user.username,
        name: formData.name,
        regNumber: formData.regNumber,
        teamName: formData.requestedTeam,
        status: 'PENDING',
        timestamp: Date.now()
      });
      setRequestStatus('PENDING');
    }

    setIsEditing(false);
    setIsApplying(false);
  };

  const isEventOpen = eventConfig.startTime && eventConfig.endTime && 
                    now >= eventConfig.startTime && now <= eventConfig.endTime;
  const isFuture = eventConfig.startTime && now < eventConfig.startTime;

  const formatTimeRemaining = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  if (!user.registration) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-[2rem] p-8 md:p-10 relative shadow-2xl animate-in zoom-in duration-500">
          <div className="flex items-center gap-4 mb-6">
            <ClubLogo size="sm" />
            <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">Initialize Identity</h2>
          </div>
          <p className="text-slate-500 mb-8 text-sm italic">You must complete your agent profile before accessing the iCreate mission grid.</p>
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Agent Name</label><input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm" placeholder="Full Name" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Registration ID</label><input required type="text" value={formData.regNumber} onChange={e => setFormData({...formData, regNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm" placeholder="e.g. 21BCE1000" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Batch</label><input required type="text" value={formData.batch} onChange={e => setFormData({...formData, batch: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm" placeholder="e.g. 2025" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Phone</label><input required type="tel" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm" placeholder="+91..." /></div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Gender Identification</label>
              <div className="flex gap-2">
                {['Male', 'Female', 'Other'].map(g => (
                  <button key={g} type="button" onClick={() => setFormData({...formData, gender: g})} className={`flex-1 py-3 rounded-xl border font-bold text-[10px] md:text-xs uppercase tracking-widest transition-all ${formData.gender === g ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'}`}>{g}</button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={!formData.gender} className="w-full bg-blue-600 py-5 rounded-xl font-black text-white uppercase tracking-widest mt-4 shadow-xl shadow-blue-900/30 hover:bg-blue-500 transition-all text-sm disabled:opacity-50">Complete Authorization</button>
            <button type="button" onClick={onLogout} className="w-full text-[10px] font-black text-slate-600 uppercase tracking-widest mt-2 hover:text-slate-400">Abort & Logout</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <ClubLogo size="sm" />
            <div className="flex items-center gap-6 lg:gap-12 ml-2 md:ml-4">
              <div>
                <div className="text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest leading-tight">Student Portal</div>
                <div className="text-white font-bold leading-tight uppercase text-xs md:text-base">iCreate Hub</div>
              </div>
              <div className="hidden lg:flex gap-8">
                <button onClick={() => setActiveTab('MISSION')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'MISSION' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white'}`}>Mission</button>
                <button onClick={() => setActiveTab('PROFILE')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'PROFILE' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-400 hover:text-white'}`}>Profile</button>
                <div className="w-px h-6 bg-slate-800 self-center"></div>
                <button onClick={onViewAbout} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">About</button>
                <button onClick={onViewCouncil} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">Council</button>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 md:gap-6">
            <div className="text-right hidden sm:block">
              <div className="text-[9px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Agent</div>
              <div className="text-blue-400 font-mono font-bold text-xs md:text-sm truncate max-w-[120px]">{user.username.split('@')[0]}</div>
            </div>
            <button onClick={onLogout} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg transition-colors text-slate-400 hover:text-white"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg></button>
          </div>
        </div>
        {/* Mobile Navigation Strip */}
        <div className="lg:hidden flex bg-slate-950 border-t border-slate-800 overflow-x-auto no-scrollbar">
           <button onClick={() => setActiveTab('MISSION')} className={`px-5 py-3 whitespace-nowrap text-[10px] font-black uppercase tracking-widest ${activeTab === 'MISSION' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-600'}`}>Mission Control</button>
           <button onClick={() => setActiveTab('PROFILE')} className={`px-5 py-3 whitespace-nowrap text-[10px] font-black uppercase tracking-widest ${activeTab === 'PROFILE' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-slate-600'}`}>My Profile</button>
           <button onClick={onViewAbout} className="px-5 py-3 whitespace-nowrap text-[10px] font-black uppercase tracking-widest text-slate-600">About</button>
           <button onClick={onViewCouncil} className="px-5 py-3 whitespace-nowrap text-[10px] font-black uppercase tracking-widest text-slate-600">Council</button>
        </div>
      </nav>

      <main className="container mx-auto py-8 md:py-12">
        {activeTab === 'MISSION' ? (
          <div className="animate-in fade-in slide-in-from-left duration-500 space-y-8 md:space-y-12">
            {!isInnoquestRegistered && (
              <div className="relative overflow-hidden group">
                <div className="absolute inset-0 bg-blue-600/20 blur-3xl rounded-[2.5rem]"></div>
                <div className="relative bg-slate-900 border border-blue-500/30 rounded-[1.5rem] md:rounded-[2.5rem] p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-10 shadow-2xl shadow-blue-900/10">
                  <div className="text-center md:text-left">
                    <div className="inline-block px-3 py-1 mb-4 rounded-full bg-blue-600/20 border border-blue-400/30 text-blue-400 text-[9px] font-black uppercase tracking-widest animate-pulse">Available Operation</div>
                    <h2 className="text-3xl md:text-6xl font-black text-white mb-4 tracking-tighter uppercase leading-none">InnoQuest <span className="text-blue-500 italic">2024</span></h2>
                    <p className="text-slate-400 text-sm md:text-lg max-w-xl leading-relaxed">Register your ID now to unlock the 7-level engineering sequence. Limited slots available for live evaluation.</p>
                  </div>
                  <button onClick={onInnoquestRegister} className="w-full md:w-auto px-10 md:px-16 py-6 md:py-8 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl md:rounded-3xl uppercase tracking-[0.2em] text-xs md:text-sm shadow-[0_0_40px_rgba(37,99,235,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-4">
                    Register Mission ID <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 px-1">
              <div><h1 className="text-3xl md:text-4xl font-black text-white mb-2 uppercase tracking-tighter">Mission Control</h1><p className="text-slate-500 text-xs md:text-sm">Execute engineering modules and climb the ranks.</p></div>
              <div className="bg-slate-900/50 border border-slate-800 px-4 md:px-6 py-3 rounded-xl md:rounded-2xl flex items-center gap-4 w-full md:w-auto justify-center">
                 <div className="text-right"><div className="text-[8px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Active Round</div><div className="text-blue-400 font-mono font-bold text-xs md:text-sm">{eventConfig.roundName || 'WAITING'}</div></div>
                 <div className="h-8 w-px bg-slate-800"></div>
                 <div className="text-right"><div className="text-[8px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Agents</div><div className="text-white font-mono font-bold text-xs md:text-sm">{totalInnoParticipants}</div></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="lg:col-span-2 relative group">
                <div className={`absolute inset-0 bg-gradient-to-br ${isEventOpen ? 'from-blue-600 to-purple-700' : 'from-slate-800 to-slate-900'} rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity blur-xl -z-10`}></div>
                <div className={`h-full bg-slate-900 border-2 ${isEventOpen ? 'border-slate-800 group-hover:border-blue-500/50' : 'border-slate-900 opacity-60'} rounded-[1.5rem] md:rounded-[2.5rem] p-8 md:p-10 flex flex-col justify-between overflow-hidden transition-all group-hover:-translate-y-1`}>
                  <div className="relative z-10">
                    <div className={`px-4 py-1.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest border mb-6 inline-block ${isEventOpen ? 'bg-green-600/20 text-green-400 border-green-500/20' : isFuture ? 'bg-yellow-600/20 text-yellow-500 border-yellow-500/20' : 'bg-red-600/20 text-red-400 border-red-500/20'}`}>
                      {isEventOpen ? 'Mission Active' : isFuture ? 'Schedule Pending' : 'Mission Concluded'}
                    </div>
                    <h2 className="text-4xl md:text-6xl font-black text-white mb-6 tracking-tighter uppercase leading-none">InnoQuest</h2>
                    <p className="text-slate-400 text-sm md:text-lg max-w-lg mb-8 leading-relaxed">7 levels of sequential challenges from basic circuit topology to firmware security patches.</p>
                    {isFuture && eventConfig.startTime && (<div className="bg-slate-950/50 border border-slate-800 p-4 md:p-6 rounded-xl md:rounded-2xl inline-block"><div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Gate Opens In:</div><div className="text-xl md:text-2xl font-mono text-yellow-500 font-bold">{formatTimeRemaining(eventConfig.startTime - now)}</div></div>)}
                  </div>
                  <div className="mt-8 flex items-center justify-between z-10">
                    {isInnoquestRegistered && (
                      <button disabled={!isEventOpen} onClick={onStartQuest} className={`flex items-center gap-3 font-black uppercase tracking-widest transition-all text-xs md:text-sm ${isEventOpen ? 'text-blue-400 group-hover:gap-5 cursor-pointer' : 'text-slate-600 cursor-not-allowed'}`}>
                        {isEventOpen ? 'Initialize Challenge' : isFuture ? 'Locked: Window Pending' : 'Locked: Window Closed'}
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/50 border border-slate-800 p-6 md:p-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col justify-center">
                <h3 className="text-base md:text-lg font-bold text-white mb-6 uppercase tracking-tighter border-b border-slate-800 pb-3">Agent Status</h3>
                <div className="space-y-6">
                   <div className="flex items-center gap-3 text-green-400">
                     <div className={`w-2 h-2 rounded-full ${isInnoquestRegistered ? 'bg-green-500 animate-pulse' : 'bg-slate-600'}`}></div>
                     <span className="text-xs font-bold uppercase tracking-widest">{isInnoquestRegistered ? 'Registration Active' : 'Registry Required'}</span>
                   </div>
                   <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-[10px] md:text-[11px] space-y-3 shadow-inner">
                      <div className="flex justify-between border-b border-slate-900 pb-1"><span>AGENT:</span><span className="text-white truncate max-w-[120px]">{user.registration?.name}</span></div>
                      <div className="flex justify-between border-b border-slate-900 pb-1"><span>BATCH:</span><span className="text-white">{user.registration?.batch}</span></div>
                      <div className="flex justify-between pt-1"><span className="text-slate-500 uppercase">Rank:</span><span className="text-blue-400 font-bold">{leaderboardEntries.findIndex(e => e.username === user.username) !== -1 ? `#${leaderboardEntries.findIndex(e => e.username === user.username) + 1}` : 'N/A'}</span></div>
                   </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                 <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tighter">Live Rankings</h2>
                 <div className="flex items-center gap-3"><span className="text-[8px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Global Stream</span><div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div></div>
              </div>
              <Leaderboard entries={leaderboardEntries} currentUsername={user.username} />
            </div>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-right duration-500 max-w-4xl mx-auto px-1">
            <div className="mb-8 md:mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div><h1 className="text-3xl md:text-4xl font-black text-white mb-2 uppercase tracking-tighter">Agent Identity</h1><p className="text-slate-500 text-xs md:text-sm">Manage your credentials and identification details.</p></div>
              <button onClick={() => setIsEditing(!isEditing)} className={`w-full md:w-auto px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${isEditing ? 'bg-red-600 border-red-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-blue-500'}`}>{isEditing ? 'Cancel Edit' : 'Modify Identity'}</button>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-[1.5rem] md:rounded-[2.5rem] p-6 md:p-10 shadow-2xl">
              <form onSubmit={handleRegisterSubmit} className="space-y-6 md:space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                  <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Full Name</label><input disabled={!isEditing} type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'} text-sm`} /></div>
                  <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Registration Number</label><input disabled={!isEditing} type="text" value={formData.regNumber} onChange={e => setFormData({...formData, regNumber: e.target.value})} className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'} text-sm`} /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                  <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Batch</label><input disabled={!isEditing} type="text" value={formData.batch} onChange={e => setFormData({...formData, batch: e.target.value})} className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'} text-sm`} /></div>
                  <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Phone</label><input disabled={!isEditing} type="tel" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'} text-sm`} /></div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Gender</label>
                    {isEditing ? (
                      <select value={formData.gender} onChange={e => { const val = e.target.value; setFormData({...formData, gender: val}); setIsApplying(val === 'Request Council'); }} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm">
                        <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option><option value="Request Council">Request Council Access</option>
                      </select>
                    ) : (<div className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white opacity-60 text-sm">{formData.gender}</div>)}
                  </div>
                </div>
                {isEditing && isApplying && requestStatus === 'NONE' && (
                  <div className="p-6 md:p-8 bg-blue-600/10 border border-blue-500/30 rounded-2xl md:rounded-3xl animate-in zoom-in duration-300">
                    <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">Council Parameters</h3>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1 mb-2 block">Target Department</label>
                    <select required value={formData.requestedTeam} onChange={e => setFormData({...formData, requestedTeam: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 text-sm">
                      <option value="">Select Department...</option>{teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                  </div>
                )}
                {requestStatus === 'PENDING' && (<div className="p-5 bg-yellow-600/10 border border-yellow-500/30 rounded-2xl flex items-center gap-4"><div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></div><span className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest">Application Under Review</span></div>)}
                {isEditing && (<button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 py-5 rounded-xl font-black text-white uppercase tracking-widest transition-all shadow-xl text-xs">Apply Profile Patch</button>)}
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;