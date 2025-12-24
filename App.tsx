import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  where
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { signInWithPopup, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { db, auth, googleProvider } from './firebase';
import { GameLevel, Player, LeaderboardEntry, AppView, User, UserType, RegistrationData, EventConfig, Team, ClubStats } from './types';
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

  // History management
  const historyViewRef = useRef<AppView>(currentView);

  const getCol = (type: UserType) => type === 'student' ? 'students' : type === 'admin' ? 'admins' : 'core_team';

  // Return to correct dashboard based on user type/role
  const returnToDashboard = useCallback(() => {
    if (!currentUser) {
      setCurrentView(AppView.WELCOME);
      return;
    }
    if (currentUser.type === 'student') {
      setCurrentView(AppView.STUDENT_DASHBOARD);
    } else {
      const role = currentUser.registration?.teamRole;
      const isAdminRoute = currentUser.type === 'admin' || 
                           role === 'Admin' || 
                           role === 'President' || 
                           role === 'Vice President' || 
                           role === 'Finance Lead' ||
                           role === 'Faculty Coordinator';
      setCurrentView(isAdminRoute ? AppView.ADMIN_DASHBOARD : AppView.CORE_TEAM_DASHBOARD);
    }
  }, [currentUser]);

  // History Sync Logic
  useEffect(() => {
    // Initial history state setup
    window.history.replaceState({ view: currentView }, "");

    const handlePopState = (e: PopStateEvent) => {
      const targetView = e.state?.view || AppView.WELCOME;
        
      // Confirmation for exiting game
      if (historyViewRef.current === AppView.GAME && targetView !== AppView.GAME) {
        if (!window.confirm("Abort current mission? Your progress is saved up to the last completed level.")) {
          // Push back to game view in history to "undo" the back button
          window.history.pushState({ view: AppView.GAME }, "");
          return;
        }
      }

      historyViewRef.current = targetView;
      setCurrentView(targetView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update history when view changes programmatically
  useEffect(() => {
    if (historyViewRef.current !== currentView) {
      window.history.pushState({ view: currentView }, "");
      historyViewRef.current = currentView;
    }
  }, [currentView]);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && firebaseUser.email) {
        if (!firebaseUser.email.endsWith('@vitbhopal.ac.in')) {
          await auth.signOut();
          return;
        }
        if (!currentUser || currentUser.username !== firebaseUser.email) {
          await handleLogin(firebaseUser.email, false);
        }
      }
    });
    return () => unsubscribe();
  }, [currentUser]);

  // View Routing Logic
  useEffect(() => {
    if (!currentUser) return;
    
    // Don't auto-route if the user is explicitly viewing About, Council or is in the Game
    if (currentView === AppView.ABOUT || currentView === AppView.COUNCIL || currentView === AppView.GAME) return;

    if (currentUser.type === 'student') {
      setCurrentView(AppView.STUDENT_DASHBOARD);
    } else {
      const role = currentUser.registration?.teamRole;
      const isAdminRoute = currentUser.type === 'admin' || 
                           role === 'Admin' || 
                           role === 'President' || 
                           role === 'Vice President' || 
                           role === 'Finance Lead' ||
                           role === 'Faculty Coordinator';

      if (isAdminRoute && (currentUser.registration || currentUser.type === 'admin')) {
        setCurrentView(AppView.ADMIN_DASHBOARD);
      } else {
        setCurrentView(AppView.CORE_TEAM_DASHBOARD);
      }
    }
  }, [currentUser?.registration?.teamRole, currentUser?.type, currentUser?.registration]);

  // Config listener
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "config", "event"), (snapshot) => {
      if (snapshot.exists()) setEventConfig(snapshot.data() as EventConfig);
    }, (error) => console.error("Config error:", error));
    return () => unsubscribe();
  }, []);

  // Club Stats listener
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "config", "stats"), (snapshot) => {
      if (snapshot.exists()) setClubStats(snapshot.data() as ClubStats);
    }, (error) => console.error("Stats error:", error));
    return () => unsubscribe();
  }, []);

  // Leaderboard listener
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

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "teams"), (snapshot) => {
      setTeams(snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name } as Team)));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const collections: {col: string, type: UserType}[] = [
      { col: 'students', type: 'student' },
      { col: 'admins', type: 'admin' },
      { col: 'core_team', type: 'core-team' }
    ];
    const unsubscribes = collections.map(({ col, type }) => 
      onSnapshot(collection(db, col), (snapshot) => {
        setAllUsers(prev => {
          const others = prev.filter(u => getCol(u.type) !== col);
          const current = snapshot.docs.map(d => ({ ...d.data(), username: d.id, type: type } as User));
          return [...others, ...current];
        });
      })
    );
    return () => unsubscribes.forEach(unsub => unsub());
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "team_requests"), (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "innoquest_registrations"), (snapshot) => {
      setTotalInnoParticipants(snapshot.size);
    });
    return () => unsubscribe();
  }, []);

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
    } catch (e) { console.error("InnoQuest Reg Error:", e); }
  };

  const handleStartQuest = async () => {
    if (!currentUser || !isInnoquestRegistered) return;
    const entryId = `${eventConfig.roundId}_${currentUser.username}`;
    const entrySnap = await getDoc(doc(db, "leaderboard", entryId));
    let resumeLevel = GameLevel.CIPHER;
    let accumulatedTime = 0;
    let effectiveStartTime = Date.now();
    if (entrySnap.exists()) {
      const data = entrySnap.data() as LeaderboardEntry;
      resumeLevel = data.levelReached + 1;
      accumulatedTime = data.totalTime || 0;
      effectiveStartTime = Date.now() - accumulatedTime;
      if (resumeLevel >= GameLevel.COMPLETE) resumeLevel = GameLevel.COMPLETE;
    }
    setPlayer({ ...currentUser, startTime: effectiveStartTime, currentLevel: resumeLevel, attempts: 0 });
    setGameStartTime(effectiveStartTime);
    setCurrentView(AppView.GAME);
  };

  const handleLogin = async (username: string, isManual: boolean = true) => {
    if (isManual && !username.endsWith('@0904')) {
      alert("not authorize, please use continue with google");
      return;
    }

    let detectedType: UserType = 'student';
    try {
      const adminSnap = await getDoc(doc(db, 'admins', username));
      if (adminSnap.exists()) {
        detectedType = 'admin';
      } else {
        const coreSnap = await getDoc(doc(db, 'core_team', username));
        if (coreSnap.exists()) {
          detectedType = 'core-team';
        }
      }
      const collectionName = getCol(detectedType);
      const userDocRef = doc(db, collectionName, username);
      const userSnap = await getDoc(userDocRef);
      let userToSet: User;
      if (!userSnap.exists()) {
        userToSet = { username, type: detectedType };
        await setDoc(userDocRef, userToSet);
      } else {
        userToSet = { ...userSnap.data(), username: userSnap.id, type: detectedType } as User;
      }
      setCurrentUser(userToSet);
    } catch (err) {
      console.error("System: Firestore resolution failed", err);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;
      
      if (email) {
        if (!email.endsWith('@vitbhopal.ac.in')) {
          await auth.signOut();
          alert("Please login with your college email (@vitbhopal.ac.in)");
          return;
        }
        await handleLogin(email, false);
      }
    } catch (error: any) {
      console.error("Auth: Google Flow Terminated", error.code, error.message);
      if (error.code !== 'auth/popup-closed-by-user') {
        alert(`Authentication Error: ${error.message}`);
      }
    }
  };

  const handleRegister = async (data: RegistrationData) => {
    if (!currentUser) return;
    try { await updateDoc(doc(db, getCol(currentUser.type), currentUser.username), { registration: data }); } catch (e) { console.error("Registration error:", e); }
  };

  const handleAcceptRequest = async (requestId: string) => {
    const req = requests.find(r => r.id === requestId);
    if (!req) return;
    try {
      const studentSnap = await getDoc(doc(db, 'students', req.username));
      if (!studentSnap.exists()) return;
      const studentData = studentSnap.data() as User;
      await setDoc(doc(db, 'core_team', req.username), { ...studentData, type: 'core-team', registration: { ...studentData.registration, teamName: req.teamName, teamRole: 'Member' } });
      await deleteDoc(doc(db, 'students', req.username));
      await deleteDoc(doc(db, 'team_requests', requestId));
    } catch (e) { console.error("Error accepting request:", e); }
  };

  const handleDeclineRequest = async (requestId: string) => {
    try { await deleteDoc(doc(db, 'team_requests', requestId)); } catch (e) { console.error("Error declining request:", e); }
  };

  const handleLevelComplete = useCallback(async () => {
    if (!player) return;
    const completedLevel = player.currentLevel;
    const nextLevel = completedLevel + 1;
    const now = Date.now();
    const entryId = `${eventConfig.roundId}_${player.username}`;
    const currentTotalTime = now - player.startTime;
    const newEntry: LeaderboardEntry = { 
      username: player.username, displayName: player.registration?.name || player.username,
      regNumber: player.registration?.regNumber || 'N/A', totalTime: currentTotalTime, 
      timestamp: now, roundId: eventConfig.roundId || 'legacy', levelReached: completedLevel, startTime: player.startTime 
    };
    try { await setDoc(doc(db, "leaderboard", entryId), newEntry); } catch (e) { console.error("Leaderboard update error:", e); }
    if (nextLevel === GameLevel.COMPLETE) {
      setPlayer(prev => prev ? { ...prev, currentLevel: nextLevel, endTime: now } : null);
      return;
    }
    setPlayer(prev => prev ? { ...prev, currentLevel: nextLevel } : null);
  }, [player, eventConfig.roundId]);

  const resetGame = () => {
    setPlayer(null);
    setGameStartTime(null);
    returnToDashboard();
  };

  const handleLogout = async () => {
    try { await auth.signOut(); } catch (e) { console.error("Sign out error:", e); }
    setCurrentUser(null); setPlayer(null); setGameStartTime(null); setIsInnoquestRegistered(false);
    setCurrentView(AppView.WELCOME);
  };

  switch (currentView) {
    case AppView.WELCOME: return <WelcomeScreen onContinue={currentUser ? returnToDashboard : () => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} />;
    case AppView.ABOUT: return <WelcomeScreen initialView="about" onContinue={currentUser ? returnToDashboard : () => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} />;
    case AppView.COUNCIL: return <WelcomeScreen initialView="team" onContinue={currentUser ? returnToDashboard : () => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} currentUser={currentUser} onBackToDashboard={returnToDashboard} />;
    case AppView.LOGIN_SELECTION: 
      if (currentUser) { returnToDashboard(); return null; }
      return <LoginSelection onLogin={(u) => handleLogin(u, true)} onGoogleLogin={handleGoogleLogin} onBack={() => setCurrentView(AppView.WELCOME)} />;
    case AppView.STUDENT_DASHBOARD:
      return currentUser ? (
        <StudentDashboard 
          user={currentUser} eventConfig={eventConfig} isInnoquestRegistered={isInnoquestRegistered}
          onStartQuest={handleStartQuest} onInnoquestRegister={handleInnoquestRegister}
          onLogout={handleLogout} onRegister={handleRegister} teams={teams} leaderboardEntries={leaderboard}
          totalInnoParticipants={totalInnoParticipants}
          onViewAbout={() => setCurrentView(AppView.ABOUT)}
          onViewCouncil={() => setCurrentView(AppView.COUNCIL)}
        />
      ) : <WelcomeScreen onContinue={() => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} />;
    case AppView.ADMIN_DASHBOARD:
      return currentUser ? (
        <AdminDashboard 
          user={currentUser} allUsers={allUsers} teams={teams} requests={requests}
          onAcceptRequest={handleAcceptRequest} onDeclineRequest={handleDeclineRequest}
          eventConfig={eventConfig} onUpdateEventConfig={handleUpdateEventConfig} 
          onLogout={handleLogout} onStartQuest={handleStartQuest}
          clubStats={clubStats} onUpdateClubStats={handleUpdateClubStats}
          onViewAbout={() => setCurrentView(AppView.ABOUT)}
          onViewCouncil={() => setCurrentView(AppView.COUNCIL)}
        />
      ) : <WelcomeScreen onContinue={() => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} />;
    case AppView.CORE_TEAM_DASHBOARD:
      return currentUser ? (
        <CoreTeamDashboard 
          user={currentUser} allUsers={allUsers} teams={teams} requests={requests}
          onAcceptRequest={handleAcceptRequest} onDeclineRequest={handleDeclineRequest}
          onStartQuest={handleStartQuest} onLogout={handleLogout} onRegister={handleRegister}
          eventConfig={eventConfig} isInnoquestRegistered={isInnoquestRegistered}
          onInnoquestRegister={handleInnoquestRegister} leaderboardEntries={leaderboard}
          totalInnoParticipants={totalInnoParticipants}
          onViewAbout={() => setCurrentView(AppView.ABOUT)}
          onViewCouncil={() => setCurrentView(AppView.COUNCIL)}
        />
      ) : <WelcomeScreen onContinue={() => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} />;
    case AppView.GAME:
      if (!player) return <WelcomeScreen onContinue={() => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} />;
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col">
          <Header player={player} gameStartTime={gameStartTime} onQuit={resetGame} onLevelJump={(l) => setPlayer(p => p ? {...p, currentLevel: l} : null)} leaderboardEntries={leaderboard} />
          <main className="flex-1 container mx-auto p-4 md:p-8">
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
                  <p className="text-sm text-slate-500 mb-2 uppercase tracking-widest font-black">Round: {eventConfig.roundName}</p>
                  <p className="text-xl text-slate-400">Sequence completed in <span className="text-blue-400 font-mono">{((player.endTime! - player.startTime) / 60000).toFixed(2)} min</span></p>
                </div>
                <Leaderboard entries={leaderboard} currentUsername={player.username} />
                <button onClick={resetGame} className="mt-8 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-8 rounded-lg transition-all border border-slate-700 uppercase tracking-widest text-xs">Return to Dashboard</button>
              </div>
            )}
          </main>
          <footer className="p-4 text-center text-slate-600 text-[10px] font-black uppercase tracking-widest">&copy; {new Date().getFullYear()} iCreate club VIT Bhopal</footer>
        </div>
      );
    default: return <WelcomeScreen onContinue={() => setCurrentView(AppView.LOGIN_SELECTION)} allUsers={allUsers} clubStats={clubStats} />;
  }
};

export default App;