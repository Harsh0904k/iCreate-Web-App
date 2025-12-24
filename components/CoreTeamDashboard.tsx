import React, { useState, useEffect } from 'react';
import { User, Team, RegistrationData, TeamRole, EventConfig, LeaderboardEntry } from '../types';
import { ClubLogo } from './WelcomeScreen';
import { doc, updateDoc, getDoc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import Leaderboard from './Leaderboard';

interface CoreTeamDashboardProps {
  user: User;
  allUsers: User[];
  teams: Team[];
  requests: any[];
  onAcceptRequest: (id: string) => void;
  onDeclineRequest: (id: string) => void;
  onStartQuest: () => void;
  onLogout: () => void;
  onRegister: (data: RegistrationData) => void;
  eventConfig: EventConfig;
  isInnoquestRegistered: boolean;
  onInnoquestRegister: () => void;
  leaderboardEntries: LeaderboardEntry[];
  totalInnoParticipants: number;
  onViewAbout: () => void;
  onViewCouncil: () => void;
}

const roleHierarchy: Record<TeamRole, number> = {
  'Admin': 0,
  'Faculty Coordinator': 1,
  'President': 2,
  'Vice President': 3,
  'Finance Lead': 4,
  'Finance Co-Lead': 5,
  'Recruitment Lead': 6,
  'Recruitment Co-Lead': 7,
  'Student Coordinator': 8,
  'Lead': 9,
  'Co-Lead': 10,
  'Core Member': 11,
  'Member': 12
};

type CoreTab = 'OPERATIONS' | 'TEAM' | 'RECRUITMENT' | 'PROFILE';

const CoreTeamDashboard: React.FC<CoreTeamDashboardProps> = ({ 
  user, allUsers, teams, requests, onAcceptRequest, onDeclineRequest, onStartQuest, onLogout, onRegister,
  eventConfig, isInnoquestRegistered, onInnoquestRegister, leaderboardEntries, totalInnoParticipants,
  onViewAbout, onViewCouncil
}) => {
  const [now, setNow] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<CoreTab>('OPERATIONS');
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [formData, setFormData] = useState({
    name: user.registration?.name || '',
    regNumber: user.registration?.regNumber || '',
    batch: user.registration?.batch || '',
    phoneNumber: user.registration?.phoneNumber || '',
    gender: user.registration?.gender || '',
    teamName: user.registration?.teamName || '',
    teamRole: user.registration?.teamRole || 'Member' as TeamRole
  });
  const [inspectMember, setInspectMember] = useState<User | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user.registration) {
      setFormData({
        name: user.registration.name,
        regNumber: user.registration.regNumber,
        batch: user.registration.batch,
        phoneNumber: user.registration.phoneNumber,
        gender: user.registration.gender,
        teamName: user.registration.teamName || '',
        teamRole: user.registration.teamRole || 'Member'
      });
    }
  }, [user.registration]);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRegister({ ...formData, timestamp: Date.now() });
    setIsEditing(false);
  };

  const handleUpdateRole = async (targetUsername: string, role: TeamRole) => {
    try {
      const userRef = doc(db, 'core_team', targetUsername);
      await updateDoc(userRef, {
        'registration.teamRole': role
      });
    } catch (e) {
      console.error("Error updating role:", e);
    }
  };

  const handleRemoveMember = async (targetUsername: string) => {
    if (!targetUsername) {
      alert("Error: Target identifier is missing.");
      return;
    }
    
    if (isRemoving) return;

    const message = `REMOVAL PROTOCOL: Are you sure you want to demote ${targetUsername}? 
This will:
1. Revoke all department access.
2. Delete the council record.
3. Revert them to standard student status.

Confirm demotion?`;

    if (!window.confirm(message)) return;

    setIsRemoving(true);
    try {
      const coreRef = doc(db, 'core_team', targetUsername);
      const coreSnap = await getDoc(coreRef);
      if (!coreSnap.exists()) {
        alert("CRITICAL ERROR: Document not found in council registry.");
        setIsRemoving(false);
        return;
      }
      const userData = coreSnap.data();
      const studentData = {
        ...userData,
        type: 'student',
        registration: userData.registration ? {
          ...userData.registration,
          teamName: null,
          teamRole: null
        } : null
      };
      await setDoc(doc(db, 'students', targetUsername), studentData);
      await deleteDoc(coreRef);
      alert(`SUCCESS: ${targetUsername} has been removed from council and demoted to student status.`);
      setInspectMember(null);
    } catch (err: any) {
      console.error("[CORE] Critical operation failure:", err);
      alert(`SYSTEM ERROR: ${err?.message || "Internal operation failed."}`);
    } finally {
      setIsRemoving(false);
    }
  };

  const isManagement = 
    user.registration?.teamRole === 'Lead' || 
    user.registration?.teamRole === 'Co-Lead' ||
    user.registration?.teamRole === 'President' ||
    user.registration?.teamRole === 'Vice President' ||
    user.registration?.teamRole === 'Faculty Coordinator';

  const isStudentLikeRole = user.registration?.teamRole === 'Member' || user.registration?.teamRole === 'Core Member';

  const myTeamMembers = allUsers
    .filter(u => u.type === 'core-team' && u.registration?.teamName === user.registration?.teamName && u.username !== user.username)
    .sort((a, b) => (roleHierarchy[a.registration?.teamRole || 'Member'] || 99) - (roleHierarchy[b.registration?.teamRole || 'Member'] || 99));

  const deptRequests = requests.filter(r => r.teamName === user.registration?.teamName);

  const roleColor = user.registration?.teamRole === 'Lead' ? 'text-red-500' : user.registration?.teamRole === 'Co-Lead' ? 'text-orange-500' : user.registration?.teamRole === 'Core Member' ? 'text-blue-400' : 'text-purple-400';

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

  const MemberDetailCard = ({ member, onClose, removing, onRemove }: { member: User, onClose: () => void, removing: boolean, onRemove: (username: string) => void }) => (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300" onClick={onClose}>
      <div 
        className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-[2.5rem] p-10 relative shadow-2xl" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-purple-600"></div>
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
        <div className="flex items-center gap-6 mb-8">
          <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-3xl">🛡️</div>
          <div>
            <h3 className="text-xl font-black text-white">{member.registration?.name}</h3>
            <div className={`text-[10px] font-black uppercase tracking-widest ${member.registration?.teamRole === 'Lead' ? 'text-red-500' : member.registration?.teamRole === 'Co-Lead' ? 'text-orange-500' : 'text-blue-400'}`}>{member.registration?.teamRole}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6 mb-8 text-sm">
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Reg ID</div><div className="font-mono text-slate-300">{member.registration?.regNumber}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gmail / Callsign</div><div className="font-mono text-slate-300 truncate">{member.username}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Phone</div><div className="font-mono text-slate-300">{member.registration?.phoneNumber}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Batch</div><div className="font-mono text-slate-300">{member.registration?.batch}</div></div>
        </div>
        <div className="space-y-3">
          <button type="button" onClick={onClose} disabled={removing} className="w-full bg-slate-800 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white hover:bg-slate-700 transition-colors disabled:opacity-50">Back to List</button>
          {isManagement && (
            <button 
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemove(member.username);
              }} 
              disabled={removing}
              className={`w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 ${removing ? 'bg-red-900/50 text-red-500' : 'bg-red-600/10 border border-red-500/30 text-red-500 hover:bg-red-600 hover:text-white'}`}
            >
              {removing ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-red-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                  Processing...
                </>
              ) : 'Remove from Team'}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (!user.registration) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-[2.5rem] p-10 relative shadow-2xl animate-in zoom-in duration-500">
          <div className="flex items-center gap-4 mb-8"><ClubLogo size="sm" /><h2 className="text-3xl font-black text-white uppercase tracking-tighter">Council Authorization</h2></div>
          <p className="text-slate-500 mb-8 text-sm italic">Define your department and credentials to access council operations.</p>
          <form onSubmit={handleRegisterSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Member Name</label><input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500" placeholder="Full Name" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-tighter">Registration ID</label><input required type="text" value={formData.regNumber} onChange={e => setFormData({...formData, regNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500" placeholder="e.g. 21BCE1000" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Batch / Year</label><input required type="text" value={formData.batch} onChange={e => setFormData({...formData, batch: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500" placeholder="e.g. 2025" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Phone Link</label><input required type="tel" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500" placeholder="+91..." /></div>
            </div>
            <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Assign Department</label><select required value={formData.teamName} onChange={e => setFormData({...formData, teamName: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500"><option value="">Select a Team...</option>{teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}</select></div>
            <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Gender Identification</label><div className="flex gap-4">{['Male', 'Female', 'Other'].map(g => (<button key={g} type="button" onClick={() => setFormData({...formData, gender: g})} className={`flex-1 py-3 rounded-xl border font-bold text-xs uppercase tracking-widest transition-all ${formData.gender === g ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'}`}>{g}</button>))}</div></div>
            <button type="submit" disabled={!formData.gender || !formData.teamName} className="w-full bg-purple-600 py-5 rounded-xl font-black text-white uppercase tracking-widest mt-4 shadow-xl shadow-purple-900/30 hover:bg-purple-500 transition-colors disabled:opacity-50">Authorize Council Access</button>
            <button type="button" onClick={onLogout} className="w-full text-[10px] font-black text-slate-600 uppercase tracking-widest mt-2 hover:text-slate-400">Abort & Logout</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {inspectMember && (
        <MemberDetailCard 
          member={inspectMember} 
          onClose={() => setInspectMember(null)} 
          removing={isRemoving}
          onRemove={handleRemoveMember}
        />
      )}
      
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-4">
              <ClubLogo size="sm" />
              <div className="flex items-center gap-8 ml-4">
                <div>
                  <div className="text-[10px] font-black text-purple-500 uppercase tracking-widest leading-tight">Member Terminal</div>
                  <div className="text-white font-bold leading-tight uppercase">{user.registration?.teamName} Council</div>
                </div>
                <div className="hidden lg:flex gap-6">
                  <button onClick={onViewAbout} className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">About</button>
                  <button onClick={onViewCouncil} className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">Council</button>
                </div>
              </div>
            </div>
            <div className="hidden md:flex gap-8">
              <button onClick={() => setActiveTab('OPERATIONS')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'OPERATIONS' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>Operations</button>
              {isManagement && (
                <>
                  <button onClick={() => setActiveTab('TEAM')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'TEAM' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>My Team</button>
                  <button onClick={() => setActiveTab('RECRUITMENT')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'RECRUITMENT' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>
                    Recruitment
                    {deptRequests.length > 0 && <span className="absolute -top-1 -right-4 w-4 h-4 bg-purple-600 rounded-full text-[8px] flex items-center justify-center text-white font-bold border border-slate-900">{deptRequests.length}</span>}
                  </button>
                </>
              )}
              <button onClick={() => setActiveTab('PROFILE')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'PROFILE' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>My Profile</button>
            </div>
          </div>
          <button onClick={onLogout} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg></button>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12">
        {activeTab === 'OPERATIONS' && (
          <div className="animate-in fade-in slide-in-from-left duration-500 space-y-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div>
                <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Council Operations</h1>
                <p className="text-slate-500">Callsign: <span className="text-purple-400 font-bold">{user.username}</span> | Role: <span className={`${roleColor} font-black uppercase tracking-widest`}>{user.registration?.teamRole || 'Member'}</span></p>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 px-6 py-3 rounded-2xl flex items-center gap-4">
                 <div className="text-right">
                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Active In Round</div>
                    <div className="text-blue-400 font-mono font-bold text-sm">{eventConfig.roundName || 'WAITING'}</div>
                 </div>
                 <div className="h-8 w-px bg-slate-800"></div>
                 <div className="text-right">
                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Agents</div>
                    <div className="text-white font-mono font-bold text-sm">{totalInnoParticipants}</div>
                 </div>
              </div>
            </div>

            {/* InnoQuest Attractive Call-to-Action for Member/Core Member roles just like students */}
            {isStudentLikeRole && !isInnoquestRegistered && (
              <div className="relative overflow-hidden group">
                <div className="absolute inset-0 bg-blue-600/20 blur-3xl rounded-[2.5rem]"></div>
                <div className="relative bg-slate-900 border border-blue-500/30 rounded-[2.5rem] p-12 flex flex-col md:flex-row items-center justify-between gap-10 shadow-2xl shadow-blue-900/10">
                  <div className="text-center md:text-left">
                    <div className="inline-block px-3 py-1 mb-4 rounded-full bg-blue-600/20 border border-blue-400/30 text-blue-400 text-[9px] font-black uppercase tracking-widest animate-pulse">Council Participation</div>
                    <h2 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter uppercase leading-none">InnoQuest <span className="text-blue-500 italic">2024</span></h2>
                    <p className="text-slate-400 text-lg max-w-xl">Members and Core Members compete in the standard circuit. Register your ID to initialize your sequence record.</p>
                  </div>
                  <button 
                    onClick={onInnoquestRegister} 
                    className="w-full md:w-auto px-16 py-8 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-3xl uppercase tracking-[0.2em] text-sm shadow-[0_0_40px_rgba(37,99,235,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-4"
                  >
                    Register Mission ID
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 relative group cursor-pointer" onClick={onStartQuest}>
                <div className={`absolute inset-0 bg-gradient-to-br ${isStudentLikeRole ? (isEventOpen ? 'from-blue-600 to-purple-700' : 'from-slate-800 to-slate-900') : 'from-purple-600 to-indigo-700'} rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity blur-xl -z-10`}></div>
                <div className={`h-full bg-slate-900 border-2 border-slate-800 rounded-[2.5rem] p-10 flex flex-col justify-between overflow-hidden transition-all group-hover:border-purple-500/50 group-hover:-translate-y-1 ${isStudentLikeRole && !isEventOpen && !isFuture ? 'opacity-60' : ''}`}>
                  <div className="relative z-10">
                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border mb-8 inline-block 
                      ${isStudentLikeRole ? 
                        (isEventOpen ? 'bg-green-600/20 text-green-400 border-green-500/20' : isFuture ? 'bg-yellow-600/20 text-yellow-500 border-yellow-500/20' : 'bg-red-600/20 text-red-400 border-red-500/20') :
                        'bg-purple-600/20 text-purple-400 border-purple-500/20'}`}>
                      {isStudentLikeRole ? 
                        (isEventOpen ? 'Mission Active' : isFuture ? 'Schedule Pending' : 'Mission Concluded') : 
                        'Development Testing'}
                    </div>
                    <h2 className="text-6xl font-black text-white mb-6 tracking-tighter">InnoQuest <span className="text-2xl block text-slate-500 font-mono mt-2">{isStudentLikeRole ? 'Competition Sequence' : 'Staging Build'}</span></h2>
                    <p className="text-slate-400 text-lg max-w-lg mb-10 leading-relaxed">
                      {isStudentLikeRole ? 'Complete the 7-level engineering sequence and compete on the live rankings.' : 'Council members have priority access to the quest system for quality assurance and module verification.'}
                    </p>
                    
                    {isStudentLikeRole && isFuture && eventConfig.startTime && (
                      <div className="bg-slate-950/50 border border-slate-800 p-6 rounded-2xl inline-block mb-4">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Gate Opens In:</div>
                        <div className="text-2xl font-mono text-yellow-500 font-bold">{formatTimeRemaining(eventConfig.startTime - now)}</div>
                      </div>
                    )}
                  </div>
                  <div className="mt-12 flex items-center justify-between z-10">
                    {(!isStudentLikeRole || isInnoquestRegistered) && (
                      <div className={`flex items-center gap-3 font-black uppercase tracking-widest transition-all 
                        ${(!isStudentLikeRole || isEventOpen) ? 'text-purple-400 group-hover:gap-5 cursor-pointer' : 'text-slate-600 cursor-not-allowed'}`}>
                        {isStudentLikeRole ? 
                          (isEventOpen ? 'Initialize Challenge' : isFuture ? 'Locked: Window Pending' : 'Locked: Window Closed') : 
                          'Launch Test Sequence'}
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-8">
                <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem]">
                  <h3 className="text-lg font-bold text-white mb-4 uppercase tracking-tighter">Identity Card</h3>
                  <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 font-mono text-[11px] space-y-3">
                    <div className="flex justify-between border-b border-slate-800 pb-2"><span>AGENT:</span><span className="text-white">{user.registration?.name}</span></div>
                    <div className="flex justify-between border-b border-slate-800 pb-2"><span>DEPT:</span><span className="text-purple-400">{user.registration?.teamName}</span></div>
                    <div className="flex justify-between border-b border-slate-800 pb-2"><span>ROLE:</span><span className={roleColor}>{user.registration?.teamRole || 'Member'}</span></div>
                    <div className="flex justify-between border-b border-slate-800 pb-2"><span>RANK:</span><span className="text-blue-400 font-bold">{leaderboardEntries.findIndex(e => e.username === user.username) !== -1 ? `#${leaderboardEntries.findIndex(e => e.username === user.username) + 1}` : 'UNRANKED'}</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Rankings for Members/Core Members just like student dashboard */}
            {isStudentLikeRole && (
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                   <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Live Rankings</h2>
                   <div className="flex items-center gap-3">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Global Stream</span>
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                   </div>
                </div>
                <Leaderboard entries={leaderboardEntries} currentUsername={user.username} />
              </div>
            )}
          </div>
        )}

        {activeTab === 'TEAM' && isManagement && (
          <div className="animate-in fade-in slide-in-from-bottom duration-700">
             <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
               <div>
                  <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">My Department Roster</h1>
                  <p className="text-slate-500">Managing <span className="text-purple-500 font-bold uppercase">{user.registration?.teamName}</span> members.</p>
               </div>
             </div>
             
             <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                        <th className="px-8 py-6">Name</th>
                        <th className="px-8 py-6">Team</th>
                        <th className="px-8 py-6">Role</th>
                        <th className="px-8 py-6">Reg Number</th>
                        <th className="px-8 py-6">Gmail</th>
                        <th className="px-8 py-6 text-right">Management</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {myTeamMembers.map((m, i) => (
                        <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                          <td onClick={() => setInspectMember(m)} className="px-8 py-6 cursor-pointer">
                            <div className="font-bold text-white group-hover:text-purple-400 transition-colors">{m.registration?.name}</div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="bg-purple-600/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest mb-1 inline-block">{m.registration?.teamName}</div>
                          </td>
                          <td className="px-8 py-6">
                            <div className={`text-[9px] font-black uppercase tracking-widest block 
                              ${m.registration?.teamRole?.includes('Faculty') ? 'text-blue-400' : 
                                m.registration?.teamRole?.includes('President') ? 'text-red-500' : 
                                m.registration?.teamRole?.includes('Lead') ? 'text-orange-500' : 'text-slate-500'}`}>
                              {m.registration?.teamRole || 'Member'}
                            </div>
                          </td>
                          <td className="px-8 py-6 font-mono text-xs text-slate-400">{m.registration?.regNumber}</td>
                          <td className="px-8 py-6">
                            <div className="text-[10px] font-mono text-slate-500 truncate max-w-[150px]">{m.username}</div>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex gap-2 justify-end items-center">
                              <button 
                                type="button"
                                onClick={() => handleUpdateRole(m.username, 'Core Member')}
                                className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${m.registration?.teamRole === 'Core Member' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500 hover:text-white'}`}
                              >Core Member</button>
                              <button 
                                type="button"
                                onClick={() => handleUpdateRole(m.username, 'Member')}
                                className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${(m.registration?.teamRole === 'Member' || !m.registration?.teamRole) ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-500 hover:text-white'}`}
                              >Member</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'RECRUITMENT' && isManagement && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500">
             <div className="mb-10 flex justify-between items-end">
               <div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Dept. Recruitment</h1><p className="text-slate-500">Review applications specifically for the <span className="text-purple-400 font-bold">{user.registration?.teamName}</span> council.</p></div>
             </div>
             <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                   <thead>
                     <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                       <th className="px-8 py-6">Applicant</th>
                       <th className="px-8 py-6">ID Credentials</th>
                       <th className="px-8 py-6 text-right">Operational Status</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-800/50">
                     {deptRequests.map((req, i) => (
                       <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                         <td className="px-8 py-6">
                           <div className="font-bold text-white">{req.name}</div>
                           <div className="text-[10px] font-mono text-slate-500">{req.username}</div>
                         </td>
                         <td className="px-8 py-6 font-mono text-xs text-slate-400">{req.regNumber}</td>
                         <td className="px-8 py-6 text-right">
                           <div className="flex gap-2 justify-end">
                             <button onClick={() => onAcceptRequest(req.id)} className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">Accept Entry</button>
                             <button onClick={() => onDeclineRequest(req.id)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">Decline</button>
                           </div>
                         </td>
                       </tr>
                     ))}
                     {deptRequests.length === 0 && (
                       <tr>
                         <td colSpan={3} className="px-8 py-20 text-center text-slate-600 italic font-medium uppercase tracking-[0.2em] text-xs">No active applications for this department.</td>
                       </tr>
                     )}
                   </tbody>
                 </table>
               </div>
             </div>
          </div>
        )}

        {activeTab === 'PROFILE' && (
          <div className="animate-in fade-in slide-in-from-right duration-500 max-w-4xl mx-auto">
            <div className="mb-12 flex justify-between items-end">
              <div>
                <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">My Council Identity</h1>
                <p className="text-slate-500">Update your credentials and operational metadata.</p>
              </div>
              <button 
                onClick={() => setIsEditing(!isEditing)} 
                className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${isEditing ? 'bg-red-600 border-red-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-purple-500'}`}
              >
                {isEditing ? 'Cancel Edit' : 'Modify Credentials'}
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl">
              <form onSubmit={handleRegisterSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Full Name</label>
                    <input 
                      disabled={!isEditing} 
                      type="text" 
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'}`}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Registration Number</label>
                    <input 
                      disabled={!isEditing} 
                      type="text" 
                      value={formData.regNumber} 
                      onChange={e => setFormData({...formData, regNumber: e.target.value})} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Batch</label>
                    <input 
                      disabled={!isEditing} 
                      type="text" 
                      value={formData.batch} 
                      onChange={e => setFormData({...formData, batch: e.target.value})} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'}`}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Phone Number</label>
                    <input 
                      disabled={!isEditing} 
                      type="tel" 
                      value={formData.phoneNumber} 
                      onChange={e => setFormData({...formData, phoneNumber: e.target.value})} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 transition-all ${!isEditing && 'opacity-60 cursor-not-allowed'}`}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Gender</label>
                    {isEditing ? (
                      <select 
                        value={formData.gender} 
                        onChange={e => setFormData({...formData, gender: e.target.value})} 
                        className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    ) : (
                      <div className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white opacity-60">{formData.gender}</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Assigned Department</label>
                    <div className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-purple-400 font-black uppercase tracking-widest opacity-80">{user.registration?.teamName}</div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Assigned Role</label>
                    <div className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-xl font-black uppercase tracking-widest opacity-80 ${roleColor}`}>{user.registration?.teamRole || 'Member'}</div>
                  </div>
                </div>

                {isEditing && (
                  <button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 py-5 rounded-xl font-black text-white uppercase tracking-widest transition-all shadow-xl shadow-purple-900/20">
                    Deploy Profile Update
                  </button>
                )}
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CoreTeamDashboard;