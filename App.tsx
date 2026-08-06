
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  query, 
  orderBy, 
  limit,
  updateDoc,
  getDoc,
  deleteDoc,
  where,
  Unsubscribe
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { signInWithPopup, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { db, auth, googleProvider } from './firebase';
import { GameLevel, Player, LeaderboardEntry, AppView, User, UserType, RegistrationData, EventConfig, Team, ClubStats, ClubBranding } from './types';
import Header from './components/Header';
import CircuitPuzzle from './components/CircuitPuzzle';
import CipherPuzzle from './components/CipherPuzzle';
import GridOperatorPuzzle from './components/GridOperatorPuzzle';
import LogicGatePuzzle from './components/LogicGatePuzzle';
import CppPuzzle from './components/CppPuzzle';
import CppPuzzleAdvanced from './components/CppPuzzleAdvanced';
import IntegratedPuzzle from './components/IntegratedPuzzle';
import IotPuzzle from './components/IotPuzzle';
import CppBinaryFusion from './components/CppBinaryFusion';
import Leaderboard from './components/Leaderboard';
import WelcomeScreen from './components/WelcomeScreen';
import LoginSelection from './components/LoginSelection';
import StudentDashboard from './components/StudentDashboard';
import AdminDashboard from './components/AdminDashboard';
import CoreTeamDashboard from './components/CoreTeamDashboard';
import VerifyCertificate from './components/VerifyCertificate';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.WELCOME);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [player, setPlayer] = useState<Player | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [gameStartTime, setGameStartTime] = useState<number | null>(null);
  const [eventConfig, setEventConfig] = useState<EventConfig>({ startTime: null, endTime: null, roundId: 'default', roundName: 'Round 1' });
  const [clubBranding, setClubBranding] = useState<ClubBranding>({ collegeLogo: '', clubLogo: '' });
  const [clubStats, setClubStats] = useState<ClubStats>({ 
    activeCreators: '150+', 
    eventsHosted: '10+', 
    projectsMade: '40+', 
    registeredStudents: '200+',
    facultyName: 'Dr. Jane Smith',
    facultyEmail: 'jane.smith@vitbhopal.ac.in'
  });
  const [isInnoquestRegistered, setIsInnoquestRegistered] = useState(false);
  const [totalInnoParticipants, setTotalInnoParticipants] = useState(0);
  const [isEventExpired, setIsEventExpired] = useState(false);

  const getCol = (type: UserType) => type === 'student' ? 'students' : type === 'admin' ? 'admins' : 'core_team';

  // HELPER: Permission Level check
  const isFullAdmin = useCallback((u: User | null): boolean => {
    if (!u) return false;
    if (u.type === 'admin') return true;
    const role = u.registration?.teamRole;
    return role === 'Admin' || role === 'President' || role === 'Vice President' || role === 'Finance Lead' || role === 'Faculty Coordinator' || role === 'Student Coordinator';
  }, []);

  const isCoreTeam = useCallback((u: User | null): boolean => {
    if (!u) return false;
    return u.type === 'core-team' || u.type === 'admin';
  }, []);

  const isManagementRole = useCallback((u: User | null): boolean => {
    if (!u) return false;
    const role = u.registration?.teamRole;
    return isFullAdmin(u) || role === 'Lead' || role === 'Co-Lead' || role === 'Recruitment Lead' || role === 'Student Coordinator';
  }, [isFullAdmin]);

  // Expiry Monitor
  useEffect(() => {
    if (currentView !== AppView.GAME || !eventConfig.endTime || isManagementRole(currentUser)) {
      setIsEventExpired(false);
      return;
    }
    const checkExpiry = () => {
      if (Date.now() > eventConfig.endTime!) setIsEventExpired(true);
    };
    checkExpiry();
    const timer = setInterval(checkExpiry, 1000);
    return () => clearInterval(timer);
  }, [currentView, eventConfig.endTime, currentUser, isManagementRole]);

  const navigateTo = useCallback((view: AppView) => {
    setCurrentView(view);
    const isRestricted = window.location.protocol === 'blob:' || window.location.hostname.includes('usercontent.goog');
    if (isRestricted) return;

    let path = '/';
    if (view === AppView.ABOUT) path = '/about';
    else if (view === AppView.COUNCIL) path = '/council';
    else if (view === AppView.CERT_VERIFY) path = '/verify';
    else if (view === AppView.ADMIN_DASHBOARD) path = '/admin';
    else if (view === AppView.STUDENT_DASHBOARD || view === AppView.CORE_TEAM_DASHBOARD) path = '/dashboard';
    
    try {
      if (window.location.pathname !== path) window.history.pushState({ view }, "", path);
    } catch (e) {}
  }, []);

  const returnToDashboard = useCallback(() => {
    setIsEventExpired(false);
    if (!currentUser) {
      navigateTo(AppView.WELCOME);
      return;
    }
    if (isFullAdmin(currentUser)) navigateTo(AppView.ADMIN_DASHBOARD);
    else if (isCoreTeam(currentUser)) navigateTo(AppView.CORE_TEAM_DASHBOARD);
    else navigateTo(AppView.STUDENT_DASHBOARD);
  }, [currentUser, navigateTo, isFullAdmin, isCoreTeam]);

  // URL Sync
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path === '/council') setCurrentView(AppView.COUNCIL);
      else if (path === '/about') setCurrentView(AppView.ABOUT);
      else if (path === '/verify') setCurrentView(AppView.CERT_VERIFY);
      else if (path === '/admin') {
        if (currentUser && isFullAdmin(currentUser)) setCurrentView(AppView.ADMIN_DASHBOARD);
        else if (currentUser) returnToDashboard();
        else setCurrentView(AppView.WELCOME);
      }
      else if (path === '/dashboard') {
        if (currentUser) returnToDashboard();
        else setCurrentView(AppView.WELCOME);
      }
      else if (path === '/') setCurrentView(AppView.WELCOME);
    };
    handleLocationChange();
    const handlePopState = (e: PopStateEvent) => {
      if (e.state && e.state.view) {
        const targetView = e.state.view as AppView;
        if (targetView === AppView.ADMIN_DASHBOARD && !isFullAdmin(currentUser)) returnToDashboard();
        else if (targetView === AppView.CORE_TEAM_DASHBOARD && !isCoreTeam(currentUser)) returnToDashboard();
        else setCurrentView(targetView);
      } else handleLocationChange();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentUser, isFullAdmin, isCoreTeam, returnToDashboard]);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser && firebaseUser.email) {
          if (!firebaseUser.email.endsWith('@vitbhopal.ac.in')) {
            await auth.signOut();
            return;
          }
          if (!currentUser || currentUser.username !== firebaseUser.email) {
            await handleLogin(firebaseUser.email, false);
          }
        }
      } catch (err) {
        console.error("Auth sync error:", err);
      }
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Public Data Listeners
  useEffect(() => {
    const unsubs: Unsubscribe[] = [];
    
    // Listen for departments
    unsubs.push(onSnapshot(collection(db, "teams"), (snapshot) => {
      setTeams(snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name } as Team)));
    }));

    // Listen for core_team + admins (for council roster)
    const publicCouncilCollections: {col: string, type: UserType}[] = [
      { col: 'core_team', type: 'core-team' },
      { col: 'admins', type: 'admin' }
    ];

    publicCouncilCollections.forEach(({ col, type }) => {
      unsubs.push(onSnapshot(collection(db, col), (snapshot) => {
        setAllUsers(prev => {
          const others = prev.filter(u => getCol(u.type) !== col);
          const current = snapshot.docs.map(d => ({ ...d.data(), username: d.id, type: type } as User));
          return [...others, ...current];
        });
      }));
    });

    // Other public configs
    unsubs.push(onSnapshot(doc(db, "config", "event"), (snapshot) => {
      if (snapshot.exists()) setEventConfig(snapshot.data() as EventConfig);
    }));
    unsubs.push(onSnapshot(doc(db, "config", "branding"), (snapshot) => {
      if (snapshot.exists()) setClubBranding(snapshot.data() as ClubBranding);
    }));
    unsubs.push(onSnapshot(doc(db, "config", "stats"), (snapshot) => {
      if (snapshot.exists()) setClubStats(snapshot.data() as ClubStats);
    }));
    unsubs.push(onSnapshot(collection(db, "innoquest_registrations"), (snapshot) => {
      setTotalInnoParticipants(snapshot.size);
    }));

    return () => unsubs.forEach(unsub => unsub());
  }, []);

  // Leaderboard Listener (Public)
  useEffect(() => {
    if (!eventConfig.roundId) return;
    const q = query(collection(db, "leaderboard"), where("roundId", "==", eventConfig.roundId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const entries = snapshot.docs.map(doc => doc.data() as LeaderboardEntry);
      const sorted = entries.sort((a, b) => {
        if (b.levelReached !== a.levelReached) return b.levelReached - a.levelReached;
        return a.totalTime - b.totalTime;
      });
      setLeaderboard(sorted);
    });
    return () => unsubscribe();
  }, [eventConfig.roundId]);

  // Sensitive Role-Based Data Listeners
  useEffect(() => {
    if (!currentUser || !isManagementRole(currentUser)) {
      setRequests([]);
      setAllUsers(prev => prev.filter(u => u.type !== 'student'));
      return;
    }

    const unsubs: Unsubscribe[] = [];

    // Management sees recruitment requests
    unsubs.push(onSnapshot(collection(db, "team_requests"), (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    }));

    // Management sees student registry
    unsubs.push(onSnapshot(collection(db, 'students'), (snapshot) => {
      setAllUsers(prev => {
        const nonStudents = prev.filter(u => u.type !== 'student');
        const currentStudents = snapshot.docs.map(d => ({ ...d.data(), username: d.id, type: 'student' } as User));
        return [...nonStudents, ...currentStudents];
      });
    }));

    return () => unsubs.forEach(unsub => unsub());
  }, [currentUser, isManagementRole]);

  // Current User Profile Sync
  useEffect(() => {
    if (!currentUser) {
      setIsInnoquestRegistered(false);
      return;
    }
    const unsubscribeUser = onSnapshot(doc(db, getCol(currentUser.type), currentUser.username), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setCurrentUser({ ...data, username: snapshot.id, type: currentUser.type } as User);
      }
    });
    
    let unsubscribeReg = () => {};
    const role = currentUser.registration?.teamRole;
    const isStudentLikeRole = currentUser.type === 'student' || role === 'Member' || role === 'Core Member';
    
    if (isStudentLikeRole) {
      unsubscribeReg = onSnapshot(doc(db, "innoquest_registrations", currentUser.username), (snapshot) => {
        setIsInnoquestRegistered(snapshot.exists());
      });
    } else {
      setIsInnoquestRegistered(true);
    }
    return () => { unsubscribeUser(); unsubscribeReg(); };
  }, [currentUser?.username, currentUser?.type, currentUser?.registration?.teamRole]);

  const handleUpdateEventConfig = async (config: EventConfig) => {
    setEventConfig(config);
    try { await setDoc(doc(db, "config", "event"), config); } catch (e) { console.error(e); }
  };

  const handleUpdateClubStats = async (stats: ClubStats) => {
    setClubStats(stats);
    try { await setDoc(doc(db, "config", "stats"), stats); } catch (e) { console.error(e); }
  };

  const handleInnoquestRegister = async () => {
    if (!currentUser) return;
    try {
      await setDoc(doc(db, "innoquest_registrations", currentUser.username), { 
        timestamp: Date.now(),
        registeredBy: currentUser.username 
      });
    } catch (e) { console.error(e); }
  };

  const handleStartQuest = async () => {
    if (!currentUser || !isInnoquestRegistered) return;
    const entryId = `${eventConfig.roundId || 'default'}_${currentUser.username}`;
    try {
      const entrySnap = await getDoc(doc(db, "leaderboard", entryId));
      let resumeLevel = GameLevel.CIPHER;
      let effectiveStartTime = Date.now();
      if (entrySnap.exists()) {
        const data = entrySnap.data() as LeaderboardEntry;
        resumeLevel = data.levelReached + 1;
        effectiveStartTime = Date.now() - (data.totalTime || 0);
        if (resumeLevel >= GameLevel.COMPLETE) resumeLevel = GameLevel.COMPLETE;
      }
      setPlayer({ ...currentUser, startTime: effectiveStartTime, currentLevel: resumeLevel, attempts: 0 });
      setGameStartTime(effectiveStartTime);
      navigateTo(AppView.GAME);
    } catch (e) { console.error(e); }
  };

  const handleLogin = async (username: string, isManual: boolean = true) => {
    if (isManual && !username.endsWith('@0904')) {
      alert("Unauthorized access protocol.");
      return;
    }
    let detectedType: UserType = 'student';
    try {
      const adminSnap = await getDoc(doc(db, 'admins', username));
      if (adminSnap.exists()) detectedType = 'admin';
      else {
        const coreSnap = await getDoc(doc(db, 'core_team', username));
        if (coreSnap.exists()) detectedType = 'core-team';
      }
      const userDocRef = doc(db, getCol(detectedType), username);
      const userSnap = await getDoc(userDocRef);
      let userToSet: User;
      if (!userSnap.exists()) {
        userToSet = { username, type: detectedType };
        await setDoc(userDocRef, userToSet);
      } else {
        userToSet = { ...userSnap.data(), username: userSnap.id, type: detectedType } as User;
      }
      setCurrentUser(userToSet);
    } catch (err) { console.error(err); }
  };

  const handleGoogleLogin = async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;
      if (email) {
        if (!email.endsWith('@vitbhopal.ac.in')) {
          await auth.signOut();
          alert("Login restricted to @vitbhopal.ac.in");
          return;
        }
        await handleLogin(email, false);
      }
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') alert(error.message);
    }
  };

  const handleRegister = async (data: RegistrationData) => {
    if (!currentUser) return;
    try { await updateDoc(doc(db, getCol(currentUser.type), currentUser.username), { registration: data }); } catch (e) { console.error(e); }
  };

  const handleAcceptRequest = async (requestId: string) => {
    const req = requests.find(r => r.id === requestId);
    if (!req) {
      alert("ERROR: Request data could not be found.");
      return;
    }

    try {
      // 1. Fetch current student profile (if any)
      const studentSnap = await getDoc(doc(db, 'students', req.username));
      const existingData = studentSnap.exists() ? studentSnap.data() : {};
      
      // 2. Prepare high-fidelity core-team document
      // We prioritize request data for 'name' and 'regNumber' as it's the most recent intent
      const newCoreMember: User = {
        ...existingData,
        username: req.username,
        type: 'core-team',
        registration: {
          ...(existingData.registration || {}),
          name: req.name || existingData.registration?.name || 'Authorized Member',
          regNumber: req.regNumber || existingData.registration?.regNumber || 'N/A',
          teamName: req.teamName,
          teamRole: 'Member',
          timestamp: Date.now()
        }
      };

      // 3. Move document to core_team collection
      await setDoc(doc(db, 'core_team', req.username), newCoreMember);

      // 4. Cleanup old collections
      await deleteDoc(doc(db, 'students', req.username));
      await deleteDoc(doc(db, 'team_requests', requestId));

      alert(`SUCCESS: ${req.name} has been integrated into the ${req.teamName} department.`);
    } catch (e: any) {
      console.error("[ACCEPT_REQ_FAILURE]", e);
      alert(`CRITICAL ERROR: Acceptance protocol failed. ${e.message}`);
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'team_requests', requestId));
      alert("Request declined and purged from queue.");
    } catch (e: any) {
      console.error("[DECLINE_REQ_FAILURE]", e);
      alert(`ERROR: Could not decline request. ${e.message}`);
    }
  };

  const handleLevelComplete = useCallback(async () => {
    if (!player) return;
    const completedLevel = player.currentLevel;
    const nextLevel = completedLevel + 1;
    const now = Date.now();
    const entryId = `${eventConfig.roundId || 'default'}_${player.username}`;
    const currentTotalTime = now - player.startTime;
    const newEntry: LeaderboardEntry = { 
      username: player.username, displayName: player.registration?.name || player.username,
      regNumber: player.registration?.regNumber || 'N/A', totalTime: currentTotalTime, 
      timestamp: now, roundId: eventConfig.roundId || 'default', levelReached: completedLevel, startTime: player.startTime 
    };
    try { await setDoc(doc(db, "leaderboard", entryId), newEntry); } catch (e) { console.error(e); }
    if (nextLevel === GameLevel.COMPLETE) {
      setPlayer(prev => prev ? { ...prev, currentLevel: nextLevel, endTime: now } : null);
      return;
    }
    setPlayer(prev => prev ? { ...prev, currentLevel: nextLevel } : null);
  }, [player, eventConfig.roundId]);

  const resetGame = () => {
    setPlayer(null); setGameStartTime(null); returnToDashboard();
  };

  const handleLogout = async () => {
    try { await auth.signOut(); } catch (e) { console.error(e); }
    setCurrentUser(null); setPlayer(null); setGameStartTime(null); setIsInnoquestRegistered(false);
    navigateTo(AppView.WELCOME);
  };

  switch (currentView) {
    case AppView.WELCOME: return <WelcomeScreen onContinue={currentUser ? returnToDashboard : () => navigateTo(AppView.LOGIN_SELECTION)} onVerifyCert={() => navigateTo(AppView.CERT_VERIFY)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} onNavigate={navigateTo} />;
    case AppView.ABOUT: return <WelcomeScreen initialView="about" onContinue={currentUser ? returnToDashboard : () => navigateTo(AppView.LOGIN_SELECTION)} onVerifyCert={() => navigateTo(AppView.CERT_VERIFY)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} onNavigate={navigateTo} />;
    case AppView.COUNCIL: return <WelcomeScreen initialView="team" onContinue={currentUser ? returnToDashboard : () => navigateTo(AppView.LOGIN_SELECTION)} onVerifyCert={() => navigateTo(AppView.CERT_VERIFY)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} onNavigate={navigateTo} />;
    case AppView.CERT_VERIFY: return <VerifyCertificate clubStats={clubStats} onBack={currentUser ? returnToDashboard : () => navigateTo(AppView.WELCOME)} />;
    case AppView.LOGIN_SELECTION: 
      if (currentUser) { returnToDashboard(); return null; }
      return <LoginSelection onLogin={(u) => handleLogin(u, true)} onGoogleLogin={handleGoogleLogin} onBack={() => navigateTo(AppView.WELCOME)} />;
    
    case AppView.STUDENT_DASHBOARD:
      if (!currentUser) return null;
      return (
        <StudentDashboard 
          user={currentUser} eventConfig={eventConfig} isInnoquestRegistered={isInnoquestRegistered}
          onStartQuest={handleStartQuest} onInnoquestRegister={handleInnoquestRegister}
          onLogout={handleLogout} onRegister={handleRegister} teams={teams} leaderboardEntries={leaderboard}
          totalInnoParticipants={totalInnoParticipants}
          onViewAbout={() => navigateTo(AppView.ABOUT)}
          onViewCouncil={() => navigateTo(AppView.COUNCIL)}
          clubStats={clubStats}
          clubBranding={clubBranding}
        />
      );

    case AppView.ADMIN_DASHBOARD:
      if (!currentUser || !isFullAdmin(currentUser)) return null;
      return (
        <AdminDashboard 
          user={currentUser} allUsers={allUsers} teams={teams} requests={requests}
          onAcceptRequest={handleAcceptRequest} onDeclineRequest={handleDeclineRequest}
          eventConfig={eventConfig} onUpdateEventConfig={handleUpdateEventConfig} 
          onLogout={handleLogout} onStartQuest={handleStartQuest}
          clubStats={clubStats} onUpdateClubStats={handleUpdateClubStats}
          onViewAbout={() => navigateTo(AppView.ABOUT)}
          onViewCouncil={() => navigateTo(AppView.COUNCIL)}
          clubBranding={clubBranding}
        />
      );

    case AppView.CORE_TEAM_DASHBOARD:
      if (!currentUser || !isCoreTeam(currentUser)) return null;
      return (
        <CoreTeamDashboard 
          user={currentUser} allUsers={allUsers} teams={teams} requests={requests}
          onAcceptRequest={handleAcceptRequest} onDeclineRequest={handleDeclineRequest}
          onStartQuest={handleStartQuest} onLogout={handleLogout} onRegister={handleRegister}
          eventConfig={eventConfig} isInnoquestRegistered={isInnoquestRegistered}
          onInnoquestRegister={handleInnoquestRegister} leaderboardEntries={leaderboard}
          totalInnoParticipants={totalInnoParticipants}
          onViewAbout={() => navigateTo(AppView.ABOUT)}
          onViewCouncil={() => navigateTo(AppView.COUNCIL)}
          clubStats={clubStats}
          clubBranding={clubBranding}
        />
      );

    case AppView.GAME:
      if (!player) return null;
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col relative">
          <Header player={player} gameStartTime={gameStartTime} onQuit={resetGame} onLevelJump={(l) => setPlayer(p => p ? {...p, currentLevel: l} : null)} leaderboardEntries={leaderboard} />
          <AnimatePresence>
            {isEventExpired && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-6 text-center">
                <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-slate-800 p-12 rounded-[3.5rem] w-full max-w-xl shadow-[0_0_100px_rgba(239,68,68,0.2)] relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-red-600"></div>
                  <h2 className="text-4xl font-black text-white uppercase tracking-tighter mb-4">Mission Terminated</h2>
                  <p className="text-slate-400 text-lg mb-10 italic leading-relaxed uppercase font-bold tracking-widest">TEMPORAL LOCKOUT ENGAGED.</p>
                  <button onClick={resetGame} className="w-full bg-slate-800 hover:bg-slate-700 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl transition-all">Return to Terminal</button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          <main className={`flex-1 container mx-auto p-4 md:p-8 ${isEventExpired ? 'pointer-events-none opacity-20' : ''}`}>
            {player.currentLevel === GameLevel.CIPHER && <CipherPuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.CPP_CODING && <CppPuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.CPP_CODING_ADVANCED && <CppPuzzleAdvanced onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.CPP_BINARY_FUSION && <CppBinaryFusion onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.IOT_CONNECT && <IotPuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.TUTORIAL && <CircuitPuzzle onComplete={handleLevelComplete} level={0} />}
            {player.currentLevel === GameLevel.SERIES && <CircuitPuzzle onComplete={handleLevelComplete} level={1} />}
            {player.currentLevel === GameLevel.PARALLEL && <CircuitPuzzle onComplete={handleLevelComplete} level={2} />}
            {player.currentLevel === GameLevel.LOGIC_GATES && <LogicGatePuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.SIGNAL_SYNC && <IntegratedPuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.GRID_OPERATOR && <GridOperatorPuzzle onComplete={handleLevelComplete} />}
            {player.currentLevel === GameLevel.COMPLETE && (
              <div className="max-w-4xl mx-auto text-center py-12">
                <div className="mb-8">
                  <div className="inline-block p-4 rounded-full bg-green-500/10 border border-green-500/50 mb-6">
                    <svg className="w-16 h-16 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <h2 className="text-5xl font-black text-white mb-2 uppercase tracking-tighter">Mission AccomplISHED</h2>
                  <Leaderboard entries={leaderboard} currentUsername={player.username} />
                  <button onClick={resetGame} className="mt-8 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-8 rounded-lg transition-all border border-slate-700 uppercase tracking-widest text-xs">Return to Dashboard</button>
                </div>
              </div>
            )}
          </main>
        </div>
      );
    default: return null;
  }
};

export default App;
