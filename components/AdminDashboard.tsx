import React, { useState, useEffect } from 'react';
import { User, EventConfig, Team, TeamRole, LeaderboardEntry, UserType, ClubStats } from '../types';
import { ClubLogo } from './WelcomeScreen';
import { addDoc, collection, doc, updateDoc, getDoc, deleteDoc, setDoc, query, where, getDocs, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import Leaderboard from './Leaderboard';

interface AdminDashboardProps {
  user: User;
  allUsers: User[];
  teams: Team[];
  requests: any[];
  onAcceptRequest: (id: string) => void;
  onDeclineRequest: (id: string) => void;
  eventConfig: EventConfig;
  onUpdateEventConfig: (config: EventConfig) => void;
  onLogout: () => void;
  onStartQuest: () => void;
  clubStats: ClubStats;
  onUpdateClubStats: (stats: ClubStats) => void;
  onViewAbout: () => void;
  onViewCouncil: () => void;
}

interface Round {
  id: string;
  name: string;
  timestamp: number;
}

interface InnoRegistration {
  id: string; // username
  timestamp: number;
  registeredBy: string;
}

type AdminView = 'SCHEDULE' | 'STUDENTS' | 'TEAM' | 'REQUESTS' | 'LEADERBOARDS' | 'CLUB_STATS';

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

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  user, allUsers, teams, requests, onAcceptRequest, onDeclineRequest, eventConfig, onUpdateEventConfig, onLogout, onStartQuest,
  clubStats, onUpdateClubStats, onViewAbout, onViewCouncil
}) => {
  const [activeView, setActiveView] = useState<AdminView>('SCHEDULE');
  const [editingConfig, setEditingConfig] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [inspectUser, setInspectUser] = useState<User | null>(null);
  
  // InnoQuest Registrations State
  const [innoRegistrations, setInnoRegistrations] = useState<InnoRegistration[]>([]);
  const [showInnoRoster, setShowInnoRoster] = useState(false);

  // Team Management State
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamName, setEditingTeamName] = useState('');

  const [tempStartTime, setTempStartTime] = useState('');
  const [tempEndTime, setTempEndTime] = useState('');
  const [tempRoundName, setTempRoundName] = useState('');

  // Club Stats temp state
  const [tempStats, setTempStats] = useState<ClubStats>({ ...clubStats });

  // Rounds state
  const [availableRounds, setAvailableRounds] = useState<Round[]>([]);
  const [exploreRoundId, setExploreRoundId] = useState('');
  const [exploreRoundName, setExploreRoundName] = useState('');
  const [exploreResults, setExploreResults] = useState<LeaderboardEntry[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Fetch InnoQuest Registrations
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "innoquest_registrations"), (snapshot) => {
      setInnoRegistrations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InnoRegistration)));
    });
    return () => unsubscribe();
  }, []);

  // Fetch available rounds
  useEffect(() => {
    const q = query(collection(db, "rounds"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAvailableRounds(snapshot.docs.map(doc => doc.data() as Round));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (eventConfig.startTime) {
      const start = new Date(eventConfig.startTime);
      const startOffset = start.getTimezoneOffset() * 60000;
      setTempStartTime(new Date(start.getTime() - startOffset).toISOString().slice(0, 16));
    }
    if (eventConfig.endTime) {
      const end = new Date(eventConfig.endTime);
      const endOffset = end.getTimezoneOffset() * 60000;
      setTempEndTime(new Date(end.getTime() - endOffset).toISOString().slice(0, 16));
    }
    setTempRoundName(eventConfig.roundName || '');
  }, [eventConfig]);

  useEffect(() => {
    setTempStats({ ...clubStats });
  }, [clubStats]);

  const handleSaveConfig = async () => {
    const sTime = tempStartTime ? new Date(tempStartTime).getTime() : null;
    const eTime = tempEndTime ? new Date(tempEndTime).getTime() : null;
    
    const isNewRound = tempRoundName !== eventConfig.roundName;
    const newRoundId = isNewRound 
      ? `round_${Date.now()}` 
      : (eventConfig.roundId || `round_${Date.now()}`);

    const nameToUse = tempRoundName || 'Unnamed Round';

    // Register round in the rounds collection
    await setDoc(doc(db, "rounds", newRoundId), {
      id: newRoundId,
      name: nameToUse,
      timestamp: Date.now()
    });

    onUpdateEventConfig({
      startTime: sTime,
      endTime: eTime,
      roundId: newRoundId,
      roundName: nameToUse
    });
    setEditingConfig(false);
  };

  const handleSaveClubStats = () => {
    onUpdateClubStats(tempStats);
    alert("Home Page statistics updated successfully.");
  };

  const handleSelectRound = async (round: Round) => {
    setExploreRoundId(round.id);
    setExploreRoundName(round.name);
    setIsSearching(true);
    try {
      const q = query(
        collection(db, "leaderboard"), 
        where("roundId", "==", round.id)
      );
      const snap = await getDocs(q);
      const entries = snap.docs.map(d => d.data() as LeaderboardEntry);
      
      const sorted = entries.sort((a, b) => {
        if (b.levelReached !== a.levelReached) return b.levelReached - a.levelReached;
        return a.totalTime - b.totalTime;
      });
      
      setExploreResults(sorted);
    } catch (err) {
      console.error(err);
      alert("Error fetching historical round data.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    try {
      await addDoc(collection(db, "teams"), { name: newTeamName.trim() });
      setNewTeamName('');
    } catch (e) { console.error("Error adding team:", e); }
  };

  const handleUpdateTeamName = async (teamId: string) => {
    if (!editingTeamName.trim()) return;
    try {
      const teamRef = doc(db, "teams", teamId);
      await updateDoc(teamRef, { name: editingTeamName.trim() });
      setEditingTeamId(null);
      setEditingTeamName('');
    } catch (e) {
      console.error("Error updating team name:", e);
    }
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (!window.confirm(`Are you sure you want to delete the department: ${teamName}?`)) return;
    try {
      await deleteDoc(doc(db, "teams", teamId));
    } catch (e) {
      console.error("Error deleting team:", e);
    }
  };

  const handleUpdateRole = async (username: string, role: TeamRole, currentType: UserType) => {
    if (username === user.username) {
      alert("Self-modification restricted to prevent administrative lockout.");
      return;
    }

    try {
      const isAdminCollectionRole = (r: TeamRole) => r === 'Admin';
      
      if (isAdminCollectionRole(role) && currentType !== 'admin') {
        const oldRef = doc(db, 'core_team', username);
        const snap = await getDoc(oldRef);
        if (snap.exists()) {
          const data = snap.data();
          await setDoc(doc(db, 'admins', username), { 
            ...data, 
            type: 'admin', 
            registration: { ...data.registration, teamRole: role } 
          });
          await deleteDoc(oldRef);
          alert(`${username} has been promoted to the Board (Admin Collection).`);
        }
      } 
      else if (!isAdminCollectionRole(role) && currentType === 'admin') {
        const oldRef = doc(db, 'admins', username);
        const snap = await getDoc(oldRef);
        if (snap.exists()) {
          const data = snap.data();
          await setDoc(doc(db, 'core_team', username), { 
            ...data, 
            type: 'core-team', 
            registration: { ...data.registration, teamRole: role } 
          });
          await deleteDoc(oldRef);
          alert(`${username} has been demoted to Core Team.`);
        }
      } 
      else {
        const colName = currentType === 'admin' ? 'admins' : 'core_team';
        const userRef = doc(db, colName, username);
        await updateDoc(userRef, {
          'registration.teamRole': role
        });
        alert(`Role updated for ${username}.`);
      }
    } catch (e) {
      console.error("Error updating role:", e);
      alert("Critical operation failure. Check console for logs.");
    }
  };

  const studentUsers = allUsers.filter(u => u.type === 'student');
  const teamUsers = allUsers.filter(u => u.type === 'core-team' || u.type === 'admin')
    .filter(u => selectedDeptFilter === 'ALL' ? true : u.registration?.teamName === selectedDeptFilter)
    .sort((a, b) => {
      const roleA = a.registration?.teamRole || 'Member';
      const roleB = b.registration?.teamRole || 'Member';
      return (roleHierarchy[roleA] || 99) - (roleHierarchy[roleB] || 99);
    });

  // Join innoRegistrations with allUsers
  const registeredInnoParticipants = innoRegistrations.map(reg => {
    const userDetails = allUsers.find(u => u.username === reg.id);
    return {
      ...reg,
      details: userDetails
    };
  }).sort((a, b) => b.timestamp - a.timestamp);

  const exportInnoParticipants = () => {
    const headers = ["Name", "Gmail", "Gender", "Batch", "Phone Number", "Registration Time"];
    const rows = registeredInnoParticipants.map(p => [
      p.details?.registration?.name || "N/A",
      p.id,
      p.details?.registration?.gender || "N/A",
      p.details?.registration?.batch || "N/A",
      p.details?.registration?.phoneNumber || "N/A",
      new Date(p.timestamp).toLocaleString()
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `innoquest_participants_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const UserDetailCard = ({ user: targetUser, onClose }: { user: User, onClose: () => void }) => (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-[2.5rem] p-10 relative shadow-2xl overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-blue-500"></div>
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
        
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 rounded-3xl bg-slate-950 border border-slate-800 flex items-center justify-center text-4xl shadow-inner">
            {targetUser.type === 'student' ? '🎓' : '🛡️'}
          </div>
          <div>
            <h3 className="text-2xl font-black text-white leading-tight">{targetUser.registration?.name || targetUser.username}</h3>
            <div className="text-xs font-mono text-red-500 uppercase tracking-widest">{targetUser.type} Portal</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gmail / Callsign</div>
            <div className="text-sm text-slate-300 font-mono truncate">{targetUser.username}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Reg Number</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.regNumber || 'PENDING'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Batch</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.batch || 'N/A'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gender</div>
            <div className="text-sm text-slate-300 font-mono uppercase">{targetUser.registration?.gender || 'N/A'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Phone Link</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.phoneNumber || 'N/A'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Auth Date</div>
            <div className="text-sm text-slate-300 font-mono">
              {targetUser.registration?.timestamp ? new Date(targetUser.registration.timestamp).toLocaleDateString() : 'N/A'}
            </div>
          </div>
        </div>

        {(targetUser.type === 'core-team' || targetUser.type === 'admin') && targetUser.registration && (
          <div className="p-6 bg-slate-950 rounded-3xl border border-slate-800 mb-8">
            <div className="flex justify-between items-center mb-4">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Institutional Status</span>
               <span className="bg-purple-600/20 text-purple-400 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                 {(targetUser.type === 'admin' || targetUser.registration?.teamRole === 'Admin') ? 'Executive Board' : targetUser.registration.teamName}
               </span>
            </div>
            <div className="text-sm text-slate-400 font-medium">
               Role: <span className="text-white font-black">{targetUser.registration.teamRole || 'Member'}</span>
            </div>
          </div>
        )}

        <button onClick={onClose} className="w-full bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-lg">Close Terminal</button>
      </div>
    </div>
  );

  const isUserFullAdmin = (u: User) => {
    if (u.type === 'admin') return true;
    const role = u.registration?.teamRole;
    return role === 'Admin' || role === 'President' || role === 'Vice President' || role === 'Finance Lead' || role === 'Faculty Coordinator';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      {inspectUser && <UserDetailCard user={inspectUser} onClose={() => setInspectUser(null)} />}
      
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <ClubLogo size="sm" />
            <div className="flex items-center gap-8 ml-4">
              <div>
                <div className="text-[10px] font-black text-red-500 uppercase tracking-widest leading-tight">Admin Terminal</div>
                <div className="text-white font-bold leading-tight uppercase">
                  {user.registration?.teamRole || 'Council Head'}
                </div>
              </div>
              <div className="hidden lg:flex gap-6">
                <button onClick={onViewAbout} className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">About</button>
                <button onClick={onViewCouncil} className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-all">Council</button>
              </div>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button onClick={() => setActiveView('SCHEDULE')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'SCHEDULE' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Schedule</button>
            <button onClick={() => setActiveView('STUDENTS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'STUDENTS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Students</button>
            <button onClick={() => setActiveView('TEAM')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'TEAM' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Team</button>
            <button onClick={() => setActiveView('REQUESTS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all relative ${activeView === 'REQUESTS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
              Requests
              {requests.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[8px] flex items-center justify-center text-white font-bold border border-slate-900">{requests.length}</span>}
            </button>
            <button onClick={() => setActiveView('LEADERBOARDS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'LEADERBOARDS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Rounds</button>
            <button onClick={() => setActiveView('CLUB_STATS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'CLUB_STATS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Club Stats</button>
          </div>

          <button onClick={onLogout} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg></button>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 flex-1">
        {activeView === 'SCHEDULE' && (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="mb-8"><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Event Scheduler</h1><p className="text-slate-500">Configure global access windows and round metadata.</p></div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl h-full">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">Timeline Parameters</h3>
                    {!editingConfig && (<button onClick={() => setEditingConfig(true)} className="bg-red-600/10 text-red-500 border border-red-500/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">Modify Schedule</button>)}
                  </div>
                  {editingConfig ? (
                    <div className="space-y-6">
                       <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Active Round Name</label><input type="text" value={tempRoundName} onChange={(e) => setTempRoundName(e.target.value)} placeholder="e.g. Morning Session" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div>
                       <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Mission Start Time</label><input type="datetime-local" value={tempStartTime} onChange={(e) => setTempStartTime(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div>
                       <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Mission End Time</label><input type="datetime-local" value={tempEndTime} onChange={(e) => setTempEndTime(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div>
                       <div className="flex gap-4 pt-4"><button onClick={handleSaveConfig} className="flex-1 bg-red-600 hover:bg-red-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-red-900/20 transition-all">Apply & Save</button><button onClick={() => setEditingConfig(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300 transition-all">Cancel</button></div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Active Round Name</div>
                        <div className="text-xl font-black text-blue-400">{eventConfig.roundName || 'NONE SET'}</div>
                        <div className="text-[10px] font-mono text-slate-700 mt-1 uppercase">ID: {eventConfig.roundId}</div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800">
                          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Starts</div>
                          <div className="text-sm font-mono text-white font-bold">{eventConfig.startTime ? new Date(eventConfig.startTime).toLocaleString() : 'PENDING'}</div>
                        </div>
                        <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800">
                          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Ends</div>
                          <div className="text-sm font-mono text-red-400 font-bold">{eventConfig.endTime ? new Date(eventConfig.endTime).toLocaleString() : 'PENDING'}</div>
                        </div>
                      </div>
                    </div>
                  )}
               </div>

               <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl h-full flex flex-col">
                  <div className="mb-8"><h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">System Controls</h3><p className="text-slate-500 text-xs italic">Administrative override tools for sequence testing.</p></div>
                  <div className="flex-1 flex flex-col justify-center items-center gap-6">
                      <div className="w-20 h-20 bg-indigo-600/10 rounded-full flex items-center justify-center border border-indigo-500/30 text-indigo-500 mb-2">
                        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                      </div>
                      <button 
                        onClick={onStartQuest}
                        className="group relative w-full bg-gradient-to-br from-indigo-600 to-purple-700 hover:from-indigo-500 hover:to-purple-600 text-white font-black py-6 rounded-3xl transition-all shadow-2xl shadow-indigo-900/40 uppercase tracking-[0.2em] active:scale-95 overflow-hidden"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-3">
                           Test Active Quest
                           <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                        </span>
                      </button>
                  </div>
               </div>
            </div>

            {/* InnoQuest Registration Registry Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl overflow-hidden relative">
               <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] pointer-events-none"></div>
               
               <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
                  <div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-1">InnoQuest Mission Roster</h3>
                    <p className="text-slate-500 text-sm">Authenticated agents registered for the current quest cycle.</p>
                  </div>
                  <div className="flex items-center gap-4">
                     <button 
                       onClick={() => setShowInnoRoster(!showInnoRoster)}
                       className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-3"
                     >
                       <svg className={`w-4 h-4 transition-transform ${showInnoRoster ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                       {showInnoRoster ? 'Hide Registry' : 'View Roster'}
                     </button>
                     <button 
                       onClick={exportInnoParticipants}
                       className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-900/20 flex items-center gap-3"
                     >
                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                       Export (.csv)
                     </button>
                  </div>
               </div>

               <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                  <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800">
                    <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1">Registered Agents</div>
                    <div className="text-3xl font-mono font-black text-white">{innoRegistrations.length}</div>
                  </div>
                  <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800">
                    <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1">Batch Distribution</div>
                    <div className="text-sm font-black text-blue-400">Multi-Node</div>
                  </div>
               </div>

               {showInnoRoster && (
                 <div className="animate-in slide-in-from-top duration-500 bg-slate-950/50 rounded-[2rem] border border-slate-800/50 overflow-hidden">
                   <div className="overflow-x-auto">
                     <table className="w-full text-left border-collapse">
                       <thead>
                         <tr className="bg-slate-950/80 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                           <th className="px-8 py-4">Agent Identity</th>
                           <th className="px-8 py-4">Verification</th>
                           <th className="px-8 py-4">Contact Link</th>
                           <th className="px-8 py-4 text-right">Timestamp</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-800/30">
                         {registeredInnoParticipants.map((p, i) => (
                           <tr key={i} className="hover:bg-slate-800/30 transition-colors group cursor-pointer" onClick={() => p.details && setInspectUser(p.details)}>
                             <td className="px-8 py-4">
                               <div className="font-bold text-slate-200 group-hover:text-blue-400 transition-colors">{p.details?.registration?.name || "Initializing..."}</div>
                               <div className="text-[10px] font-mono text-slate-600">{p.id}</div>
                             </td>
                             <td className="px-8 py-4">
                               <div className="flex flex-col gap-1">
                                 <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">ID: {p.details?.registration?.regNumber || 'N/A'}</span>
                                 <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Batch: {p.details?.registration?.batch || 'N/A'}</span>
                               </div>
                             </td>
                             <td className="px-8 py-4">
                               <div className="text-[10px] font-mono text-slate-500">{p.details?.registration?.phoneNumber || 'N/A'}</div>
                             </td>
                             <td className="px-8 py-4 text-right">
                               <div className="text-[10px] font-mono text-slate-600 uppercase">{new Date(p.timestamp).toLocaleTimeString()}</div>
                               <div className="text-[8px] text-slate-700 font-bold">{new Date(p.timestamp).toLocaleDateString()}</div>
                             </td>
                           </tr>
                         ))}
                         {registeredInnoParticipants.length === 0 && (
                           <tr><td colSpan={4} className="px-8 py-20 text-center text-slate-700 italic uppercase tracking-widest text-xs">No mission data packets received.</td></tr>
                         )}
                       </tbody>
                     </table>
                   </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activeView === 'STUDENTS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500">
            <div className="mb-10 flex justify-between items-end">
              <div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Student Registry</h1><p className="text-slate-500">Total: {studentUsers.length} authenticated.</p></div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                      <th className="px-8 py-6">Identity</th><th className="px-8 py-6">Reg Number</th><th className="px-8 py-6">Batch</th><th className="px-8 py-6 text-right">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {studentUsers.map((u, i) => (
                      <tr key={i} onClick={() => setInspectUser(u)} className="hover:bg-slate-800/30 transition-colors group cursor-pointer">
                        <td className="px-8 py-6"><div className="font-bold text-white group-hover:text-red-400 transition-colors">{u.registration?.name || u.username}</div><div className="text-[10px] font-mono text-slate-500">{u.username}</div></td>
                        <td className="px-8 py-6 font-mono text-xs text-slate-400">{u.registration?.regNumber || 'N/A'}</td>
                        <td className="px-8 py-6 text-xs text-slate-500 uppercase">{u.registration?.batch || 'N/A'}</td>
                        <td className="px-8 py-6 text-right">{u.registration ? (<span className="bg-green-600/10 text-green-500 border border-green-500/20 px-3 py-1 rounded-full text-[9px] font-black uppercase">Verified</span>) : (<span className="bg-slate-800 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">Pending Init</span>)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeView === 'TEAM' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2"><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Council Roster</h1><p className="text-slate-500">Hierarchical Control Grid.</p></div>
              <div className="flex items-center justify-end">
                <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 w-full md:w-auto"><div className="px-3 py-2 text-[9px] font-black text-slate-600 uppercase tracking-widest">Filter Dept:</div><select value={selectedDeptFilter} onChange={(e) => setSelectedDeptFilter(e.target.value)} className="bg-slate-950 text-white text-[9px] font-black uppercase tracking-widest p-2 rounded-lg outline-none border border-slate-800"><option value="ALL">All Departments</option>{teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}</select></div>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
               <div className="lg:col-span-3">
                  <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                            <th className="px-8 py-6">Name</th>
                            <th className="px-8 py-6">Team</th>
                            <th className="px-8 py-6">Role</th>
                            <th className="px-8 py-6 text-right">Authority</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {teamUsers.map((u, i) => (
                            <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                              <td onClick={() => setInspectUser(u)} className="px-8 py-6 cursor-pointer">
                                <div className="font-bold text-white group-hover:text-purple-400 transition-colors">{u.registration?.name || u.username}</div>
                              </td>
                              <td className="px-8 py-6">
                                <span className="bg-purple-600/10 text-purple-400 border border-purple-500/20 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">
                                  {isUserFullAdmin(u) ? 'Executive Board' : (u.registration?.teamName || 'Unassigned')}
                                </span>
                              </td>
                              <td className="px-8 py-6">
                                <div className={`text-[9px] font-black uppercase tracking-widest block 
                                  ${isUserFullAdmin(u) ? 'text-red-500 font-black' : 
                                    u.registration?.teamRole?.includes('Faculty') ? 'text-blue-400' : 
                                    u.registration?.teamRole?.includes('Lead') ? 'text-orange-500' : 'text-slate-500'}`}>
                                  {u.registration?.teamRole || 'Member'}
                                </div>
                              </td>
                              <td className="px-8 py-6 text-right">
                                  {u.registration ? (
                                    <select 
                                      value={u.registration.teamRole || 'Member'}
                                      onChange={(e) => handleUpdateRole(u.username, e.target.value as TeamRole, u.type)}
                                      disabled={u.username === user.username}
                                      className={`bg-slate-950 text-white text-[9px] font-black uppercase tracking-widest p-2 rounded-lg outline-none border border-slate-800 ${u.username === user.username ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                      <option value="Admin">Admin</option>
                                      <option value="Faculty Coordinator">Faculty Coordinator</option>
                                      <option value="President">President</option>
                                      <option value="Vice President">Vice President</option>
                                      <option value="Finance Lead">Finance Lead</option>
                                      <option value="Student Coordinator">Student Coordinator</option>
                                      <option value="Lead">Lead</option>
                                      <option value="Co-Lead">Co-Lead</option>
                                      <option value="Member">Member</option>
                                    </select>
                                  ) : <span className="text-[8px] text-slate-600 uppercase font-black italic">Awaiting Init</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
               </div>
               <div className="space-y-8">
                  <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-8 shadow-xl">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 border-b border-slate-800 pb-4 flex justify-between items-center">
                      Department Registry
                      <span className="text-[9px] text-blue-500">{teams.length}</span>
                    </h3>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto no-scrollbar pr-1 mb-6">
                      {teams.map(t => (
                        <div key={t.id} className="bg-slate-950/50 p-3 rounded-xl border border-slate-800 group transition-all hover:border-slate-600">
                          {editingTeamId === t.id ? (
                            <div className="flex gap-2">
                              <input 
                                autoFocus
                                type="text" 
                                value={editingTeamName} 
                                onChange={e => setEditingTeamName(e.target.value)}
                                className="flex-1 bg-slate-900 border border-blue-500/50 text-[10px] p-2 rounded outline-none text-white font-mono"
                              />
                              <button onClick={() => handleUpdateTeamName(t.id)} className="text-green-500 hover:text-green-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                              </button>
                              <button onClick={() => setEditingTeamId(null)} className="text-slate-600 hover:text-slate-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-slate-300 uppercase truncate pr-4">{t.name}</span>
                              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => { setEditingTeamId(t.id); setEditingTeamName(t.name); }}
                                  className="text-blue-500 hover:text-blue-400 p-1"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                </button>
                                <button 
                                  onClick={() => handleDeleteTeam(t.id, t.name)}
                                  className="text-red-600 hover:text-red-500 p-1"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Add Department</h3>
                    <form onSubmit={handleAddTeam} className="space-y-4">
                      <div><input type="text" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. Media, PR..." className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-red-500 text-[11px] font-mono shadow-inner"/></div>
                      <button type="submit" className="w-full bg-red-600 hover:bg-red-500 py-3 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all text-white">Authorize</button>
                    </form>
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeView === 'REQUESTS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500">
            <div className="mb-10 flex justify-between items-end">
              <div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Council Requests</h1><p className="text-slate-500">Review pending member applications.</p></div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800">
                      <th className="px-8 py-6">Applicant</th>
                      <th className="px-8 py-6">Target Dept</th>
                      <th className="px-8 py-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {requests.map((req, i) => (
                      <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                        <td className="px-8 py-6"><div className="font-bold text-white">{req.name}</div><div className="text-[10px] font-mono text-slate-500">{req.username}</div></td>
                        <td className="px-8 py-6"><span className="bg-blue-600/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-[8px] font-black uppercase">{req.teamName}</span></td>
                        <td className="px-8 py-6 text-right"><div className="flex gap-2 justify-end"><button onClick={() => onAcceptRequest(req.id)} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-[9px] font-black uppercase">Accept</button><button onClick={() => onDeclineRequest(req.id)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 px-4 py-2 rounded-lg text-[9px] font-black uppercase">Decline</button></div></td>
                      </tr>
                    ))}
                    {requests.length === 0 && (<tr><td colSpan={3} className="px-8 py-20 text-center text-slate-600 italic font-medium uppercase tracking-[0.2em] text-xs">No pending applications found.</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeView === 'LEADERBOARDS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="mb-8">
              <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Round Registry</h1>
              <p className="text-slate-500">Select a competition cycle to view real-time rankings or historical performance logs.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
               <div className="space-y-4">
                  <div className="flex items-center justify-between px-2 mb-4">
                     <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available Cycles</h3>
                     <span className="text-[9px] font-bold text-blue-500/50 uppercase">{availableRounds.length} Total</span>
                  </div>
                  <div className="space-y-2 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                    {availableRounds.map((r) => {
                      const isLive = r.id === eventConfig.roundId;
                      const isSelected = exploreRoundId === r.id;
                      return (
                        <button 
                          key={r.id}
                          onClick={() => handleSelectRound(r)}
                          className={`w-full p-5 rounded-2xl text-left border transition-all relative overflow-hidden group
                            ${isSelected ? 'bg-blue-600/10 border-blue-500 shadow-xl' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}
                          `}
                        >
                          {isLive && (
                            <div className="absolute top-0 right-0 px-2 py-1 bg-green-600 text-[8px] font-black text-white uppercase tracking-tighter rounded-bl-lg animate-pulse">
                              Live
                            </div>
                          )}
                          <div className={`font-bold text-sm mb-1 ${isSelected ? 'text-white' : 'text-slate-200'} group-hover:text-white transition-colors`}>{r.name}</div>
                          <div className="text-[9px] font-mono text-slate-500 uppercase flex items-center gap-2">
                             <span>ID: {r.id.slice(0, 12)}...</span>
                             {isLive && <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>}
                          </div>
                          <div className="text-[9px] text-slate-600 mt-2 italic font-medium">{new Date(r.timestamp).toLocaleString()}</div>
                        </button>
                      );
                    })}
                    {availableRounds.length === 0 && (
                      <div className="p-12 text-center text-slate-600 border border-dashed border-slate-800 rounded-3xl italic text-xs">
                        No rounds archived in the system terminal.
                      </div>
                    )}
                  </div>
               </div>

               <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl min-h-[600px] flex flex-col relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] pointer-events-none"></div>
                  
                  {exploreRoundId ? (
                    <div className="space-y-8 flex-1 animate-in fade-in duration-500">
                       <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-slate-800 pb-8 gap-4">
                          <div>
                             <div className="flex items-center gap-3 mb-2">
                                <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Active Data Stream</div>
                                {exploreRoundId === eventConfig.roundId && (
                                   <span className="bg-green-600/10 text-green-500 border border-green-500/20 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">LIVE ROUND</span>
                                )}
                             </div>
                             <h2 className="text-4xl font-black text-white uppercase tracking-tighter">{exploreRoundName}</h2>
                             <div className="text-[10px] font-mono text-slate-600 mt-1 uppercase">Transmission ID: {exploreRoundId}</div>
                          </div>
                          <div className="text-right">
                             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Authenticated Logs</div>
                             <div className="text-3xl font-mono font-black text-blue-400">{exploreResults.length} <span className="text-xs text-slate-600 font-bold ml-1 uppercase">Records</span></div>
                          </div>
                       </div>
                       
                       {isSearching ? (
                         <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20">
                            <svg className="animate-spin h-12 w-12 text-blue-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                            <div className="text-center">
                               <div className="text-xs font-black text-white uppercase tracking-[0.2em] mb-1">Decrypting Registry...</div>
                               <div className="text-[9px] text-slate-600 font-mono uppercase">Querying cloud storage shards</div>
                            </div>
                         </div>
                       ) : (
                         <div className="animate-in fade-in slide-in-from-bottom duration-700">
                           <Leaderboard entries={exploreResults} currentUsername={user.username} />
                         </div>
                       )}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 py-20">
                       <div className="w-24 h-24 bg-slate-950 border border-slate-800 rounded-3xl flex items-center justify-center text-5xl mb-8 shadow-inner">📡</div>
                       <h3 className="text-2xl font-black text-slate-300 uppercase tracking-widest">Select a Competition Cycle</h3>
                       <p className="text-sm text-slate-500 max-w-sm mt-4 leading-relaxed">
                          Initialize a real-time data link by choosing an active or archived round from the mission manifest on the left.
                       </p>
                    </div>
                  )}
               </div>
            </div>
          </div>
        )}

        {activeView === 'CLUB_STATS' && (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="mb-8">
              <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Club Statistics</h1>
              <p className="text-slate-500">Set the values displayed in the home page statistics and about section.</p>
            </div>
            
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Active Creators</label>
                    <input 
                      type="text" 
                      value={tempStats.activeCreators} 
                      onChange={e => setTempStats({ ...tempStats, activeCreators: e.target.value })}
                      placeholder="e.g. 150+" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Events Hosted</label>
                    <input 
                      type="text" 
                      value={tempStats.eventsHosted} 
                      onChange={e => setTempStats({ ...tempStats, eventsHosted: e.target.value })}
                      placeholder="e.g. 10+" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Projects Made</label>
                    <input 
                      type="text" 
                      value={tempStats.projectsMade} 
                      onChange={e => setTempStats({ ...tempStats, projectsMade: e.target.value })}
                      placeholder="e.g. 40+" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Registered Students</label>
                    <input 
                      type="text" 
                      value={tempStats.registeredStudents} 
                      onChange={e => setTempStats({ ...tempStats, registeredStudents: e.target.value })}
                      placeholder="e.g. 200+" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
               </div>

               <div className="pt-8 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Faculty Coordinator Name</label>
                    <input 
                      type="text" 
                      value={tempStats.facultyName || ''} 
                      onChange={e => setTempStats({ ...tempStats, facultyName: e.target.value })}
                      placeholder="Full Name" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Faculty Coordinator Email</label>
                    <input 
                      type="email" 
                      value={tempStats.facultyEmail || ''} 
                      onChange={e => setTempStats({ ...tempStats, facultyEmail: e.target.value })}
                      placeholder="Email Link" 
                      className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono"
                    />
                  </div>
               </div>
               
               <button 
                 onClick={handleSaveClubStats}
                 className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-blue-900/20 uppercase tracking-[0.2em] active:scale-95"
               >
                 Deploy Stats Update
               </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;