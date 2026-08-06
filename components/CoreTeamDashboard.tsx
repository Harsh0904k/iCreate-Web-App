import React, { useState, useEffect } from 'react';
import { User, Team, RegistrationData, TeamRole, EventConfig, LeaderboardEntry, ClubStats, DaySchedule, ClubBranding } from '../types';
import { ClubLogo } from './WelcomeScreen';
import { doc, updateDoc, getDoc, setDoc, deleteDoc, collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import Leaderboard from './Leaderboard';
import Certificate from './Certificate';
import TimetableGrid from './TimetableGrid';
import TeamAvailabilityGrid from './TeamAvailabilityGrid';
import { motion, AnimatePresence } from 'framer-motion';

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
  clubStats: ClubStats;
  // Added clubBranding to fix TS prop validation error
  clubBranding: ClubBranding;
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

type CoreTab = 'OPERATIONS' | 'TEAM' | 'RECRUITMENT' | 'CREDENTIALS' | 'PROFILE';
type TeamSubTab = 'ROSTER' | 'AVAILABILITY';

const CoreTeamDashboard: React.FC<CoreTeamDashboardProps> = ({ 
  user, allUsers, teams, requests, onAcceptRequest, onDeclineRequest, onStartQuest, onLogout, onRegister,
  eventConfig, isInnoquestRegistered, onInnoquestRegister, leaderboardEntries, totalInnoParticipants,
  onViewAbout, onViewCouncil, clubStats,
  // Destructured clubBranding
  clubBranding
}) => {
  const [now, setNow] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<CoreTab>('OPERATIONS');
  const [teamSubTab, setTeamSubTab] = useState<TeamSubTab>('ROSTER');
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [selectedCertRecord, setSelectedCertRecord] = useState<any | null>(null);
  const [myCertificates, setMyCertificates] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: user.registration?.name || '',
    regNumber: user.registration?.regNumber || '',
    batch: user.registration?.batch || '',
    phoneNumber: user.registration?.phoneNumber || '',
    gender: user.registration?.gender || '',
    teamName: user.registration?.teamName || '',
    teamRole: user.registration?.teamRole || 'Member' as TeamRole,
    timetable: user.registration?.timetable || [] as DaySchedule[]
  });
  const [inspectMember, setInspectMember] = useState<User | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch all certificates for this team member's registration number
  useEffect(() => {
    if (!user.registration?.regNumber) return;

    const q = query(
      collection(db, "issued_certificates"),
      where("regNumber", "==", user.registration.regNumber)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const certs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMyCertificates(certs.sort((a: any, b: any) => (b.issuedAt?.seconds || 0) - (a.issuedAt?.seconds || 0)));
    });

    return () => unsubscribe();
  }, [user.registration?.regNumber]);

  useEffect(() => {
    if (user.registration) {
      setFormData({
        name: user.registration.name,
        regNumber: user.registration.regNumber,
        batch: user.registration.batch,
        phoneNumber: user.registration.phoneNumber,
        gender: user.registration.gender,
        teamName: user.registration.teamName || '',
        teamRole: user.registration.teamRole || 'Member',
        timetable: user.registration.timetable || []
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
    user.registration?.teamRole === 'Student Coordinator' ||
    user.registration?.teamRole === 'Faculty Coordinator';

  const isStudentLikeRole = user.registration?.teamRole === 'Member' || user.registration?.teamRole === 'Core Member';

  const myTeamMembers = allUsers
    .filter(u => (u.type === 'core-team' || u.type === 'admin') && u.registration?.teamName === user.registration?.teamName)
    .sort((a, b) => (roleHierarchy[a.registration?.teamRole || 'Member'] || 99) - (roleHierarchy[b.registration?.teamRole || 'Member'] || 99));

  const deptRequests = requests.filter(r => r.teamName === user.registration?.teamName);

  const roleColor = user.registration?.teamRole === 'Lead' ? 'text-red-500' : user.registration?.teamRole === 'Co-Lead' ? 'text-orange-500' : user.registration?.teamRole === 'Core Member' ? 'text-blue-400' : 'text-purple-400';

  const isEventOpen = eventConfig.startTime && eventConfig.endTime && 
                    now >= eventConfig.startTime && now <= eventConfig.endTime;
  const isFuture = eventConfig.startTime && now < eventConfig.startTime;

  const handleCardClick = () => {
    // If it's a student-like role, only allow starting if the event is actually open
    if (isStudentLikeRole) {
      if (isEventOpen) {
        onStartQuest();
      } else {
        // Do nothing if it's locked
      }
    } else {
      // Management roles can always start for staging/testing
      onStartQuest();
    }
  };

  const formatTimeRemaining = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  const isChangeRestricted = (targetUser: User) => {
    const myRole = user.registration?.teamRole;
    const targetRole = targetUser.registration?.teamRole;
    if (targetUser.username === user.username) return true;
    // 1. Co-Lead cannot change Lead
    if (myRole === 'Co-Lead' && targetRole === 'Lead') return true;
    // 2. Lead cannot change Co-Lead
    if (myRole === 'Lead' && targetRole === 'Co-Lead') return true;
    // 3. Same rank protection
    if (myRole === targetRole && (myRole === 'Lead' || myRole === 'Co-Lead')) return true;
    return false;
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
            <div className={`text-[10px] font-black uppercase tracking-widest ${member.registration?.teamRole === 'Lead' ? 'text-red-500' : member.registration?.teamRole === 'Co-Lead' ? 'text-orange-500' : member.registration?.teamRole === 'Core Member' ? 'text-blue-400' : 'text-purple-400'}`}>{member.registration?.teamRole}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6 mb-8 text-sm">
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Reg ID</div><div className="font-mono text-slate-300">{member.registration?.regNumber}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gmail / Callsign</div><div className="font-mono text-slate-300 truncate">{member.username}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Phone</div><div className="font-mono text-slate-300">{member.registration?.phoneNumber}</div></div>
           <div className="space-y-1"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Batch</div><div className="font-mono text-slate-300">{member.registration?.batch}</div></div>
        </div>
        <div className="mb-8">
           <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Availability Matrix</div>
           <TimetableGrid value={member.registration?.timetable || []} onChange={() => {}} readOnly={true} />
        </div>
        <div className="space-y-3">
          <button type="button" onClick={onClose} disabled={removing} className="w-full bg-slate-800 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white hover:bg-slate-700 transition-colors disabled:opacity-50">Back to List</button>
          {isManagement && !isChangeRestricted(member) && (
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
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Member Name</label><input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500" placeholder="Full Name" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-tighter">Registration ID</label><input required type="text" value={formData.regNumber} onChange={e => setFormData({...formData, regNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500" placeholder="e.g. 21BCE1000" /></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Batch / Year</label><input required type="text" value={formData.batch} onChange={e => setFormData({...formData, batch: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500" placeholder="e.g. 2025" /></div>
              <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Phone Link</label><input required type="tel" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500" placeholder="+91..." /></div>
            </div>
            <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Assign Department</label><select required value={formData.teamName} onChange={e => setFormData({...formData, teamName: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-purple-500"><option value="">Select a Team...</option>{teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}</select></div>
            <div><label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Gender Identification</label><div className="flex gap-4">{['Male', 'Female', 'Other'].map(g => (<button key={g} type="button" onClick={() => setFormData({...formData, gender: g})} className={`flex-1 py-3 rounded-xl border font-bold text-xs uppercase tracking-widest transition-all ${formData.gender === g ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'}`}>{g}</button>))}</div></div>
            <button type="submit" disabled={!formData.gender || !formData.teamName} className="w-full bg-purple-600 py-5 rounded-xl font-black text-white uppercase tracking-widest mt-4 shadow-xl shadow-purple-900/30 hover:bg-purple-500 transition-colors disabled:opacity-50">Authorize Council Access</button>
            <button type="button" onClick={onLogout} className="w-full text-[10px] font-black text-slate-600 uppercase tracking-widest mt-2 hover:text-slate-400">Abort & Logout</button>
          </form>
        </div>
      </div>
    );
  }

  const shadowUser: User | undefined = selectedCertRecord ? {
    username: selectedCertRecord.regNumber,
    type: 'core-team',
    registration: {
        name: selectedCertRecord.recipientName,
        regNumber: selectedCertRecord.regNumber,
        batch: "N/A",
        phoneNumber: "N/A",
        gender: "N/A",
        timestamp: Date.now(),
        certificateIssued: true,
        certificateNumber: selectedCertRecord.certificateNumber,
        certificateConfig: selectedCertRecord.customConfig
    }
  } : undefined;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <AnimatePresence>
        {selectedCertRecord && shadowUser && (
          <Certificate 
            user={shadowUser}
            clubStats={clubStats}
            onClose={() => setSelectedCertRecord(null)}
            canEdit={false}
            // Pass clubBranding to Certificate
            clubBranding={clubBranding}
          />
        )}
      </AnimatePresence>

      {inspectMember && (
        <MemberDetailCard 
          member={inspectMember} 
          onClose={() => setInspectMember(null)} 
          removing={isRemoving}
          onRemove={handleRemoveMember}
        />
      )}
      
      {showCert && <Certificate user={user} clubStats={clubStats} onClose={() => setShowCert(false)} canEdit={false} clubBranding={clubBranding} />}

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
              
              <button onClick={() => setActiveTab('TEAM')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'TEAM' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>My Team</button>
              
              {isManagement && (
                <button onClick={() => setActiveTab('RECRUITMENT')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'RECRUITMENT' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>
                  Recruitment
                  {deptRequests.length > 0 && <span className="absolute -top-1 -right-4 w-4 h-4 bg-purple-600 rounded-full text-[8px] flex items-center justify-center text-white font-bold border border-slate-900">{deptRequests.length}</span>}
                </button>
              )}
              <button onClick={() => setActiveTab('CREDENTIALS')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'CREDENTIALS' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>
                Credentials
                {myCertificates.length > 0 && <span className="absolute -top-1 -right-4 w-4 h-4 bg-blue-600 rounded-full text-[8px] flex items-center justify-center text-white font-bold border border-slate-900">{myCertificates.length}</span>}
              </button>
              <button onClick={() => setActiveTab('PROFILE')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'PROFILE' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>My Profile</button>
            </div>
          </div>
          <button onClick={onLogout} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg></button>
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

            {isStudentLikeRole && !isInnoquestRegistered && (
              <div className="relative overflow-hidden group">
                <div className="absolute inset-0 bg-blue-600/20 blur-3xl rounded-[2.5rem]"></div>
                <div className="relative bg-slate-900 border border-blue-500/30 rounded-[2.5rem] p-12 flex flex-col md:flex-row items-center justify-between gap-10 shadow-2xl shadow-blue-900/10">
                  <div className="text-center md:text-left">
                    <div className="inline-block px-3 py-1 mb-4 rounded-full bg-blue-600/20 border border-blue-400/30 text-blue-400 text-[9px] font-black uppercase tracking-widest animate-pulse">Council Participation</div>
                    <h2 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter uppercase leading-none">InnoQuest <span className="text-blue-500 italic">2025</span></h2>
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
              <div className={`lg:col-span-2 relative group ${(!isStudentLikeRole || isEventOpen) ? 'cursor-pointer' : 'cursor-not-allowed'}`} onClick={handleCardClick}>
                <div className={`absolute inset-0 bg-gradient-to-br ${isStudentLikeRole ? (isEventOpen ? 'from-blue-600 to-purple-700' : 'from-slate-800 to-slate-900') : 'from-purple-600 to-indigo-700'} rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity blur-xl -z-10`}></div>
                <div className={`h-full bg-slate-900 border-2 border-slate-800 rounded-[2.5rem] p-10 flex flex-col justify-between overflow-hidden transition-all ${(!isStudentLikeRole || isEventOpen) ? 'group-hover:border-purple-500/50 group-hover:-translate-y-1' : ''} ${isStudentLikeRole && !isEventOpen && !isFuture ? 'opacity-60' : ''}`}>
                  <div className="relative z-10">
                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border mb-8 inline-block 
                      ${isStudentLikeRole ? 
                        (isEventOpen ? 'bg-green-600/20 text-green-400 border-green-500/20' : isFuture ? 'bg-yellow-600/20 text-yellow-500 border-yellow-500/20' : 'bg-red-600/20 text-red-400 border-red-500/20') :
                        'bg-purple-600/20 text-purple-400 border-purple-500/20'}`}>
                      {isStudentLikeRole ? 
                        (isEventOpen ? 'Mission Active' : isFuture ? 'Schedule Pending' : 'Mission Concluded') : 
                        'Development Testing'}
                    </div>
                    <h2 className="text-6xl font-black text-white mb-6 tracking-tighter">InnoQuest <span className="text-2xl block text-slate-500 font-mono mt-2">{isStudentLikeRole ? '10-level Competition Sequence' : 'Staging Build'}</span></h2>
                    <p className="text-slate-400 text-lg max-w-lg mb-10 leading-relaxed">
                      {isStudentLikeRole ? 'Complete the 10-level engineering sequence and compete on the live rankings.' : 'Council members have priority access to the quest system for quality assurance and module verification.'}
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
                        ${(!isStudentLikeRole || isEventOpen) ? 'text-purple-400 group-hover:gap-5' : 'text-slate-600'}`}>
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
                <div className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col h-full shadow-xl">
                  <h3 className="text-base md:text-lg font-bold text-white mb-6 uppercase tracking-tighter border-b border-slate-800 pb-3">Latest Credentials</h3>
                  <div className="flex-1 space-y-4">
                    {myCertificates.slice(0, 3).map((cert, i) => (
                      <div key={i} className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center group hover:border-purple-500/50 transition-colors cursor-pointer" onClick={() => setSelectedCertRecord(cert)}>
                        <div>
                          <div className="text-[10px] font-black text-purple-500 uppercase tracking-widest">{cert.awardType || 'Achievement'}</div>
                          <div className="text-xs font-bold text-white truncate max-w-[140px] leading-tight mb-1">{cert.eventName || 'Official Recognition'}</div>
                          <div className="text-[8px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-1.5">
                             <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                             {cert.organization || 'iCREATE CLUB'}
                          </div>
                        </div>
                        <div className="text-slate-500 group-hover:text-purple-400 transition-colors">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                        </div>
                      </div>
                    ))}
                    {myCertificates.length === 0 && <p className="text-slate-600 text-xs italic text-center py-10 uppercase tracking-widest">No credentials issued yet.</p>}
                  </div>
                  {myCertificates.length > 0 && (
                    <button onClick={() => setActiveTab('CREDENTIALS')} className="mt-6 text-[10px] font-black text-purple-500 uppercase tracking-widest hover:text-white transition-colors">View All {myCertificates.length} Records</button>
                  )}
                </div>
              </div>
            </div>

            {isStudentLikeRole && (!isFuture && eventConfig.startTime) && (
              <div className="space-y-6 animate-in fade-in duration-1000">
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

        {activeTab === 'TEAM' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-700 space-y-12">
             <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
               <div>
                  <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">My Department</h1>
                  <p className="text-slate-500">Coordinating within <span className="text-purple-500 font-bold uppercase">{user.registration?.teamName}</span>.</p>
               </div>
               <div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800">
                  <button 
                    onClick={() => setTeamSubTab('ROSTER')}
                    className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2 ${teamSubTab === 'ROSTER' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                    Team Roster
                  </button>
                  <button 
                    onClick={() => setTeamSubTab('AVAILABILITY')}
                    className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2 ${teamSubTab === 'AVAILABILITY' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    Availability Grid
                  </button>
               </div>
             </div>
             
             {teamSubTab === 'ROSTER' ? (
               <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl animate-in fade-in slide-in-from-right duration-500">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                          <th className="px-8 py-6">Name</th>
                          <th className="px-8 py-6">Role</th>
                          {isManagement && <th className="px-8 py-6 text-right">Details</th>}
                          {isManagement && <th className="px-8 py-6 text-right">Management</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {myTeamMembers.map((m, i) => (
                          <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                            <td onClick={() => isManagement && setInspectMember(m)} className={`px-8 py-6 ${isManagement ? 'cursor-pointer' : ''}`}>
                              <div className={`font-bold text-white transition-colors ${isManagement ? 'group-hover:text-purple-400' : ''}`}>{m.registration?.name}</div>
                              <div className="text-[10px] font-mono text-slate-500 truncate max-w-[150px]">{m.username}</div>
                            </td>
                            <td className="px-8 py-6">
                              <div className={`text-[9px] font-black uppercase tracking-widest block 
                                ${m.registration?.teamRole?.includes('Faculty') ? 'text-blue-400' : 
                                  m.registration?.teamRole?.includes('President') ? 'text-red-500' : 
                                  m.registration?.teamRole?.includes('Lead') ? 'text-orange-500' : 'text-slate-500'}`}>
                                {m.registration?.teamRole || 'Member'}
                              </div>
                            </td>
                            {isManagement && (
                              <td className="px-8 py-6 text-right">
                                <button onClick={() => setInspectMember(m)} className="text-[10px] font-black text-blue-500 uppercase hover:text-white transition-colors">View Card</button>
                              </td>
                            )}
                            {isManagement && (
                              <td className="px-8 py-6 text-right">
                                {!isChangeRestricted(m) ? (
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
                                ) : (
                                  <div className="text-[8px] text-slate-600 uppercase font-black italic pr-4">{m.username === user.username ? 'Self' : 'Protected'}</div>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </div>
             ) : (
               <div className="space-y-8 animate-in fade-in slide-in-from-left duration-500">
                  <div className="flex items-center justify-between px-2 mb-4">
                     <h2 className="text-xl font-black text-white uppercase tracking-widest">Aggregate Availability</h2>
                     <div className="flex items-center gap-2">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Live Heatmap</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                     </div>
                  </div>
                  <TeamAvailabilityGrid members={myTeamMembers} />
               </div>
             )}
          </div>
        )}

        {activeTab === 'RECRUITMENT' && isManagement && (
          <div className="animate-in fade-in slide-in-from-bottom duration-700">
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

        {activeTab === 'CREDENTIALS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-8 md:space-y-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 px-1">
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white mb-2 uppercase tracking-tighter">My Credentials</h1>
                <p className="text-slate-500 text-xs md:text-sm">Verified council recognitions for {user.registration?.name}.</p>
              </div>
              <div className="bg-purple-600/10 border border-purple-500/20 px-6 py-2 rounded-full text-[10px] font-black text-purple-400 uppercase tracking-widest">
                {myCertificates.length} Official Records
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myCertificates.map((cert, i) => (
                <motion.div 
                  key={cert.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => setSelectedCertRecord(cert)}
                  className="bg-slate-900 border border-slate-800 rounded-[2rem] p-8 group hover:border-purple-500/50 transition-all cursor-pointer relative overflow-hidden shadow-2xl"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-600 to-indigo-700 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                  <div className="flex justify-between items-start mb-10">
                    <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-purple-500 group-hover:scale-110 transition-transform">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                    </div>
                    <div className="text-right">
                       <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Issued On</div>
                       <div className="text-xs font-mono text-slate-300 font-bold uppercase">{cert.issuedAt?.toDate ? cert.issuedAt.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Verified'}</div>
                    </div>
                  </div>
                  
                  <div className="mb-8">
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter leading-tight mb-2 group-hover:text-purple-400 transition-colors">
                       {cert.eventName || 'Mission Completion'}
                    </h3>
                    <div className="flex flex-col gap-1.5">
                      <div className="text-[11px] font-black text-purple-600 uppercase tracking-[0.2em]">{cert.awardType || 'Achievement'}</div>
                      <div className="flex flex-wrap gap-2">
                         <div className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-[8px] font-black text-slate-500 uppercase tracking-widest">
                            CLUB: <span className="text-slate-300">{cert.organization || 'iCREATE CLUB'}</span>
                         </div>
                         <div className="px-2 py-0.5 bg-purple-600/10 border border-blue-500/20 rounded text-[8px] font-black text-purple-400 uppercase tracking-widest">
                            COUNCIL VERIFIED
                         </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800/50 space-y-3 font-mono text-[9px] mb-8">
                     <div className="flex justify-between border-b border-slate-800/50 pb-2"><span className="text-slate-600 font-bold uppercase">Event_Ref:</span><span className="text-slate-300 truncate max-w-[140px] text-right">{cert.eventName}</span></div>
                     <div className="flex justify-between border-b border-slate-800/50 pb-2"><span className="text-slate-600 font-bold uppercase">Serial_ID:</span><span className="text-slate-400">{cert.certificateNumber}</span></div>
                     <div className="flex justify-between"><span className="text-slate-600 font-bold uppercase">Provider:</span><span className="text-purple-500 font-bold uppercase">{cert.organization}</span></div>
                  </div>

                  <button className="w-full bg-slate-800 group-hover:bg-purple-600 text-white py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                    Download Digital Copy
                  </button>
                </motion.div>
              ))}
              {myCertificates.length === 0 && (
                <div className="col-span-full py-32 text-center bg-slate-900/50 border-2 border-dashed border-slate-800 rounded-[3rem]">
                   <div className="text-5xl mb-6 opacity-20">📜</div>
                   <h3 className="text-xl font-black text-slate-600 uppercase tracking-widest">Awaiting Verification</h3>
                   <p className="text-sm text-slate-500 max-w-sm mx-auto mt-2 italic">Official recognitions for your council contributions will appear here once verified by the executive board.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'PROFILE' && (
          <div className="animate-in fade-in slide-in-from-right duration-500 max-w-4xl mx-auto space-y-12">
            <div className="flex justify-between items-end">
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

                <div className="space-y-4 pt-4">
                   <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-slate-800"></div>
                      <h3 className="text-[10px] font-black text-purple-500 uppercase tracking-[0.2em] whitespace-nowrap">Class Timetable / Availability</h3>
                      <div className="h-px flex-1 bg-slate-800"></div>
                   </div>
                   <TimetableGrid 
                    value={formData.timetable} 
                    onChange={(val) => setFormData({...formData, timetable: val})} 
                    readOnly={!isEditing}
                   />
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