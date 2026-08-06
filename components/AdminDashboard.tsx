
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { User, EventConfig, Team, TeamRole, LeaderboardEntry, UserType, ClubStats, EventGroup, CertificateConfig, ClubBranding } from '../types';
import { ClubLogo } from './WelcomeScreen';
import { addDoc, collection, doc, updateDoc, getDoc, deleteDoc, setDoc, query, where, getDocs, orderBy, onSnapshot, arrayUnion, arrayRemove, writeBatch } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import Leaderboard from './Leaderboard';
import Certificate from './Certificate';
import TeamAvailabilityGrid from './TeamAvailabilityGrid';
import { motion, AnimatePresence } from 'framer-motion';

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
  clubBranding: ClubBranding;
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

type AdminView = 'SCHEDULE' | 'STUDENTS' | 'TEAM' | 'REQUESTS' | 'LEADERBOARDS' | 'CLUB_STATS' | 'CERTIFICATES';
type CertSubView = 'BATCHES' | 'REGISTRY';
type TeamSubView = 'ROSTER' | 'AVAILABILITY';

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
  clubStats, onUpdateClubStats, onViewAbout, onViewCouncil, clubBranding
}) => {
  const [activeView, setActiveView] = useState<AdminView>('SCHEDULE');
  const [certSubView, setCertSubView] = useState<CertSubView>('BATCHES');
  const [teamSubView, setTeamSubView] = useState<TeamSubView>('ROSTER');
  const [editingConfig, setEditingConfig] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [inspectUser, setInspectUser] = useState<User | null>(null);
  const [previewCertUser, setPreviewCertUser] = useState<User | null>(null);
  const [showBlankCert, setShowBlankCert] = useState(false);
  
  // Registry Search & Filter States
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryFilterEvent, setRegistryFilterEvent] = useState('ALL');

  // Event Groups State
  const [eventGroups, setEventGroups] = useState<EventGroup[]>([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [isEditingBranding, setIsEditingBranding] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [inspectGroup, setInspectGroup] = useState<EventGroup | null>(null);
  const [templateEditingGroup, setTemplateEditingGroup] = useState<EventGroup | null>(null);

  // Team Certificate State
  const [teamCertParticipants, setTeamCertParticipants] = useState<any[] | null>(null);
  const [activeCertBatchId, setActiveCertBatchId] = useState<string | undefined>(undefined);
  const [activeCertBatchName, setActiveCertBatchName] = useState<string | undefined>(undefined);
  const [activeCertTemplate, setActiveCertTemplate] = useState<CertificateConfig | undefined>(undefined);
  
  // Global Issued Certificates Registry State
  const [issuedCerts, setIssuedCerts] = useState<any[]>([]);

  // InnoQuest Registrations State
  const [innoRegistrations, setInnoRegistrations] = useState<InnoRegistration[]>([]);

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

  // Authority levels
  const isHighAuthority = 
    user.type === 'admin' ||
    user.registration?.teamRole === 'Admin' || 
    user.registration?.teamRole === 'President' || 
    user.registration?.teamRole === 'Vice President' || 
    user.registration?.teamRole === 'Faculty Coordinator' || 
    user.registration?.teamRole === 'Student Coordinator' ||
    user.registration?.teamRole === 'Finance Lead';

  // Specific restriction for club statistics and student registry
  const canModifyClubStats = 
    user.type === 'admin' ||
    (user.registration?.teamRole && ['Admin', 'President', 'Vice President', 'Faculty Coordinator', 'Finance Lead'].includes(user.registration.teamRole));

  const canAccessStudentRegistry = canModifyClubStats;

  // Fetch Event Groups
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "event_groups"), (snapshot) => {
      setEventGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventGroup)));
    });
    return () => unsubscribe();
  }, []);

  // Fetch Global Issued Certificates
  useEffect(() => {
    const q = query(collection(db, "issued_certificates"), orderBy("issuedAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setIssuedCerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // Registry Filtering Logic
  const uniqueEvents = useMemo(() => {
    const events = new Set(issuedCerts.map(c => c.eventName).filter(Boolean));
    return Array.from(events).sort();
  }, [issuedCerts]);

  const filteredRegistry = useMemo(() => {
    return issuedCerts.filter(cert => {
      const search = registrySearch.toLowerCase();
      const matchesSearch = 
        cert.recipientName?.toLowerCase().includes(search) ||
        cert.regNumber?.toLowerCase().includes(search) ||
        cert.certificateNumber?.toLowerCase().includes(search);
      
      const matchesEvent = registryFilterEvent === 'ALL' || cert.eventName === registryFilterEvent;
      
      return matchesSearch && matchesEvent;
    });
  }, [issuedCerts, registrySearch, registryFilterEvent]);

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

  const handleResetEvent = async () => {
    const confirmMsg = "CRITICAL ACTION: Resetting will:\n" +
                      "1. Set current round to TERMINATED (locks active players out).\n" +
                      "2. DELETE all current InnoQuest registrations.\n" +
                      "3. Reset the event scheduler to Standby.\n\n" +
                      "Proceed with event-wide reset?";

    if (!window.confirm(confirmMsg)) return;
    
    setIsResetting(true);
    try {
      // Step 1: Immediately terminate current round if active by setting endTime to now
      if (eventConfig.startTime && (!eventConfig.endTime || Date.now() < eventConfig.endTime)) {
        await onUpdateEventConfig({
          ...eventConfig,
          endTime: Date.now() - 1000 // Set slightly in the past
        });
      }

      // Step 2: Clear active registrations collection
      const regSnap = await getDocs(collection(db, "innoquest_registrations"));
      if (!regSnap.empty) {
        const batch = writeBatch(db);
        regSnap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }

      // Step 3: Reset to Standby Config
      onUpdateEventConfig({
        startTime: null,
        endTime: null,
        roundId: 'standby',
        roundName: 'Standby Mode'
      });

      alert("SYSTEM: Reset sequence complete. All active modules terminated and registrations purged.");
    } catch (err: any) {
      console.error("[ADMIN] Critical Reset Error:", err);
      alert(`SYSTEM ERROR: Reset failed. ${err?.message || "Verify connection."}`);
    } finally {
      setIsResetting(false);
    }
  };

  const handleSaveClubStats = () => {
    if (!canModifyClubStats) return;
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

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    try {
      await addDoc(collection(db, "event_groups"), {
        name: newGroupName.trim(),
        studentUsernames: [],
        createdAt: Date.now()
      });
      setNewGroupName('');
      setIsCreatingGroup(false);
    } catch (e) { console.error("Error creating group:", e); }
  };

  const handleDeleteGroup = async (groupId: string, groupName: string) => {
    if (!window.confirm(`Delete event group: ${groupName}? Records will be lost.`)) return;
    try {
      await deleteDoc(doc(db, "event_groups", groupId));
      setInspectGroup(null);
    } catch (e) { console.error("Error deleting group:", e); }
  };

  const handleAddStudentToGroup = async (groupId: string, username: string) => {
    try {
      await updateDoc(doc(db, "event_groups", groupId), {
        studentUsernames: arrayUnion(username)
      });
    } catch (e) { console.error("Error adding to group:", e); }
  };

  const handleRemoveStudentFromGroup = async (groupId: string, username: string) => {
    try {
      await updateDoc(doc(db, "event_groups", groupId), {
        studentUsernames: arrayRemove(username)
      });
    } catch (e) { console.error("Error removing from group:", e); }
  };

  const isConfigSynced = (template: any, current: any) => {
    const keys = [
      'clubName', 'headerSubtext', 'titlePrefix', 'certType', 'mainTitle',
      'recipientLabel', 'idLabel', 'description', 'facultyNameOverride',
      'signatureRole', 'dateLabel', 'footerLeft', 'footerRight',
      'collegeLogoUrl', 'clubLogoUrl'
    ];
    return keys.every(k => (template[k] || '').trim() === (current[k] || '').trim());
  };

  const getMemberStatus = (username: string, group: EventGroup) => {
    const user = allUsers.find(u => u.username.toLowerCase() === username.toLowerCase());
    const userReg = user?.registration?.regNumber;
    if (!user?.registration) return 'PENDING_INIT';
    
    const existingCert = issuedCerts.find(c => c.regNumber === userReg && c.groupId === group.id);
    if (!existingCert) return 'NOT_ISSUED';

    const groupTemplate = group.defaultTemplate || {};
    const certConfig = existingCert.customConfig || {};
    
    return isConfigSynced(groupTemplate, certConfig) ? 'SYNCED' : 'STALE';
  };

  const handleIssueGroupCerts = (group: EventGroup): boolean => {
    const groupUsernamesLower = group.studentUsernames.map(u => u.toLowerCase());
    
    const membersInGroup = allUsers.filter(u => 
      groupUsernamesLower.includes(u.username.toLowerCase())
    );
    
    const membersWithProfiles = membersInGroup.filter(u => u.registration?.name && u.registration?.regNumber);
    
    const pendingAndStaleMembers = membersWithProfiles.filter(u => {
      const status = getMemberStatus(u.username, group);
      return status === 'NOT_ISSUED' || status === 'STALE';
    });

    if (group.studentUsernames.length === 0) {
      alert("Validation Error: This group has no members added to its registry.");
      return false;
    }

    if (membersWithProfiles.length === 0) {
      alert("Identity Check Failed: Found " + membersInGroup.length + " accounts, but NONE have initialized their profiles.");
      return false;
    }

    if (pendingAndStaleMembers.length === 0) {
      alert("Sync Status: All eligible members in this batch have already been issued certificates matching the current template.");
      return false;
    }

    const participants = pendingAndStaleMembers.map(m => {
      const existingCert = issuedCerts.find(c => c.regNumber === m.registration?.regNumber && c.groupId === group.id);
      
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: m.registration?.name || "Participant",
        reg: m.registration?.regNumber || "00000000",
        authToken: m.username.toUpperCase(),
        serial: existingCert?.certificateNumber || `IC/2025/CERT/${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        username: m.username
      };
    });

    setActiveCertBatchId(group.id);
    setActiveCertBatchName(group.name);
    setActiveCertTemplate(group.defaultTemplate);
    setTeamCertParticipants(participants);
    return true;
  };

  const handleSaveGroupTemplate = async (config: CertificateConfig) => {
    if (!templateEditingGroup) return;
    try {
      const groupRef = doc(db, "event_groups", templateEditingGroup.id);
      await updateDoc(groupRef, { defaultTemplate: config });
      alert(`Template saved for ${templateEditingGroup.name}. Any existing certificates in this batch will now show "Update Available".`);
      setTemplateEditingGroup(null);
    } catch (e) {
      console.error("Error saving group template:", e);
      alert("Failed to save group template.");
    }
  };

  const handleDeleteIssuedCert = async (certId: string, recipientName: string, regNumber: string) => {
    if (!window.confirm(`REVOKE CERTIFICATE: Are you sure you want to delete the record for ${recipientName}?`)) return;
    try {
      await deleteDoc(doc(db, "issued_certificates", certId));
      
      const collections = ['students', 'core_team', 'admins'];
      for (const col of collections) {
        const q = query(collection(db, col), where("registration.regNumber", "==", regNumber));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const userDoc = snap.docs[0];
          await updateDoc(userDoc.ref, {
            'registration.certificateIssued': false,
            'registration.certificateNumber': null
          });
          break;
        }
      }
      alert("Certificate record purged from registry.");
    } catch (e) {
      console.error("Delete Cert Error:", e);
    }
  };

  const handleEditIssuedCert = (cert: any) => {
    const shadowUser: User = {
      username: cert.regNumber,
      type: 'student',
      registration: {
        name: cert.recipientName,
        regNumber: cert.regNumber,
        batch: "N/A",
        phoneNumber: "N/A",
        gender: "N/A",
        timestamp: Date.now(),
        certificateConfig: cert.customConfig,
        certificateNumber: cert.certificateNumber
      }
    };
    setPreviewCertUser(shadowUser);
  };

  const handleIssueSingle = (targetUser: User) => {
    const issuanceUser = {
      ...targetUser,
      registration: targetUser.registration ? {
        ...targetUser.registration,
        certificateNumber: undefined,
        certificateConfig: undefined 
      } : undefined
    };
    setActiveCertBatchId(undefined);
    setActiveCertBatchName(undefined);
    setActiveCertTemplate(undefined);
    setPreviewCertUser(issuanceUser);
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
    } catch (e) { console.error("Error updating team name:", e); }
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (!window.confirm(`Are you sure you want to delete the department: ${teamName}?`)) return;
    try {
      await deleteDoc(doc(db, "teams", teamId));
    } catch (e) { console.error("Error deleting team:", e); }
  };

  const handleCreateTeamGroup = async (teamName: string) => {
    try {
      const teamMembers = allUsers.filter(u => 
        (u.type === 'core-team' || u.type === 'admin') && 
        u.registration?.teamName === teamName
      ).map(u => u.username);

      if (teamMembers.length === 0) {
        alert(`No members found in ${teamName} department.`);
        return;
      }

      const groupName = `${teamName} Department Recognition`;
      const existing = eventGroups.find(g => g.name === groupName);
      if (existing) {
        if (!window.confirm(`A group named "${groupName}" already exists. Create another one?`)) return;
      }

      await addDoc(collection(db, "event_groups"), {
        name: groupName,
        studentUsernames: teamMembers,
        createdAt: Date.now()
      });

      alert(`Event Group created for ${teamName}.`);
      setActiveView('CERTIFICATES');
      setCertSubView('BATCHES');
    } catch (e) { console.error("Error creating team group:", e); }
  };

  const handleUpdateRole = async (username: string, role: TeamRole, currentType: UserType) => {
    if (username === user.username) {
      alert("Self-modification restricted to prevent administrative lockout.");
      return;
    }

    if (user.registration?.teamRole === 'Student Coordinator') {
        const boardRoles = ['Admin', 'Faculty Coordinator', 'President', 'Vice President', 'Finance Lead', 'Student Coordinator'];
        const targetUser = allUsers.find(u => u.username === username);
        const targetRole = targetUser?.registration?.teamRole;
        if (targetRole && boardRoles.includes(targetRole)) {
            alert("Permission Denied: Student Coordinators cannot modify Executive Board roles.");
            return;
        }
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
          alert(`${username} has been promoted to the Board.`);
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
    } catch (e) { console.error("Error updating role:", e); }
  };

  const studentUsers = allUsers.filter(u => u.type === 'student');
  const teamUsers = allUsers.filter(u => u.type === 'core-team' || u.type === 'admin')
    .filter(u => {
      if (selectedDeptFilter === 'ALL') return true;
      if (selectedDeptFilter === 'BOARD') {
        return u.type === 'admin' || (u.registration?.teamRole && ['President', 'Vice President', 'Finance Lead', 'Student Coordinator', 'Faculty Coordinator', 'Admin'].includes(u.registration.teamRole));
      }
      return u.registration?.teamName === selectedDeptFilter;
    })
    .sort((a, b) => {
      const roleA = a.registration?.teamRole || 'Member';
      const roleB = b.registration?.teamRole || 'Member';
      return (roleHierarchy[roleA] || 99) - (roleHierarchy[roleB] || 99);
    });

  const BrandingModal = ({ onClose }: { onClose: () => void }) => {
    const [isSaving, setIsSaving] = useState(false);
    const [localBranding, setLocalBranding] = useState<ClubBranding>({ ...clubBranding });
    const collegeFileRef = useRef<HTMLInputElement>(null);
    const clubFileRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'college' | 'club') => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        if (file.size > 800000) { // ~800KB limit for Base64 in Firestore
            alert("File is too large. Optimization required (<800KB).");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result as string;
            setLocalBranding(prev => ({
                ...prev,
                [type === 'college' ? 'collegeLogo' : 'clubLogo']: base64
            }));
        };
        reader.readAsDataURL(file);
    };

    const handleSaveBranding = async () => {
        setIsSaving(true);
        try {
            await setDoc(doc(db, "config", "branding"), localBranding);
            alert("Official assets deployed to cloud registry.");
            onClose();
        } catch (e) {
            console.error(e);
            alert("Deploy failed. Check network link.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-slate-800 p-10 rounded-[3rem] w-full max-w-2xl shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
                <h3 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">Official Branding Assets</h3>
                <p className="text-slate-500 text-sm mb-10 italic">Upload official identity logos for real-time certificate injection.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                    <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Primary: College / University</label>
                        <div 
                            onClick={() => collegeFileRef.current?.click()}
                            className="aspect-square bg-slate-950 border-2 border-dashed border-slate-800 rounded-[2rem] flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition-all group relative overflow-hidden"
                        >
                            {localBranding.collegeLogo ? (
                                <img src={localBranding.collegeLogo} alt="College Logo" className="w-full h-full object-contain p-8" />
                            ) : (
                                <div className="text-center p-6 opacity-30 group-hover:opacity-100 transition-opacity">
                                    <svg className="w-10 h-10 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Attach Asset</span>
                                </div>
                            )}
                            <input ref={collegeFileRef} type="file" className="hidden" accept="image/*" onChange={e => handleFileChange(e, 'college')} />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Secondary: Club / Chapter</label>
                        <div 
                            onClick={() => clubFileRef.current?.click()}
                            className="aspect-square bg-slate-950 border-2 border-dashed border-slate-800 rounded-[2rem] flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition-all group relative overflow-hidden"
                        >
                            {localBranding.clubLogo ? (
                                <img src={localBranding.clubLogo} alt="Club Logo" className="w-full h-full object-contain p-8" />
                            ) : (
                                <div className="text-center p-6 opacity-30 group-hover:opacity-100 transition-opacity">
                                    <svg className="w-10 h-10 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Attach Asset</span>
                                </div>
                            )}
                            <input ref={clubFileRef} type="file" className="hidden" accept="image/*" onChange={e => handleFileChange(e, 'club')} />
                        </div>
                    </div>
                </div>

                <div className="flex gap-4">
                    <button 
                        onClick={handleSaveBranding} 
                        disabled={isSaving}
                        className="flex-1 bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-blue-900/20 active:scale-95 disabled:opacity-50"
                    >
                        {isSaving ? 'Synchronizing...' : 'Deploy Assets'}
                    </button>
                    <button onClick={onClose} className="flex-1 bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300">Abort</button>
                </div>
            </motion.div>
        </div>
    );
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
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Phone Link</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.phoneNumber || 'N/A'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Batch / Year</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.batch || 'N/A'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gender</div>
            <div className="text-sm text-slate-300 font-mono">{targetUser.registration?.gender || 'N/A'}</div>
          </div>
          {targetUser.registration?.teamRole && (
            <div className="space-y-1">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Council Role</div>
              <div className="text-sm text-purple-400 font-bold uppercase">{targetUser.registration.teamRole}</div>
            </div>
          )}
        </div>
        <button onClick={onClose} className="w-full bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-lg">Close Terminal</button>
      </div>
    </div>
  );

  const GroupDetailCard = ({ group, onClose }: { group: EventGroup, onClose: () => void }) => {
    const [search, setSearch] = useState('');
    const groupMembers = React.useMemo(() => {
        const groupUsernamesLower = group.studentUsernames.map(u => u.toLowerCase());
        return allUsers.filter(u => groupUsernamesLower.includes(u.username.toLowerCase()));
    }, [allUsers, group.studentUsernames]);

    const eligibleRecipients = React.useMemo(() => {
        const groupUsernamesLower = group.studentUsernames.map(u => u.toLowerCase());
        const s = search.toLowerCase();
        return allUsers.filter(u => {
            const isAlreadyInGroup = groupUsernamesLower.includes(u.username.toLowerCase());
            if (isAlreadyInGroup) return false;
            const name = u.registration?.name?.toLowerCase() || '';
            const reg = u.registration?.regNumber?.toLowerCase() || '';
            const userMatch = u.username.toLowerCase();
            return name.includes(s) || reg.includes(s) || userMatch.includes(s);
        });
    }, [allUsers, group.studentUsernames, search]);

    const hasStaleRecords = groupMembers.some(m => getMemberStatus(m.username, group) === 'STALE');

    return (
      <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[100] flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-300">
        <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl h-[85vh] rounded-[3rem] shadow-2xl flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-600"></div>
          <div className="p-8 border-b border-slate-800 flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-1">{group.name}</h2>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Event Group Registry • {group.studentUsernames.length} Recipients</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setTemplateEditingGroup(group)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 border border-slate-700 transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"/></svg>
                {group.defaultTemplate ? 'Edit Batch Template' : 'Set Batch Template'}
              </button>
              <button onClick={onClose} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>
          <div className="flex-1 flex flex-col md:flex-row min-h-0">
            <div className="flex-1 flex flex-col border-r border-slate-800 min-h-0">
              <div className="p-6 bg-slate-950/30">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4">Confirmed Batch Members</h4>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
                {groupMembers.map(m => {
                  const status = getMemberStatus(m.username, group);
                  return (
                    <div key={m.username} className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex justify-between items-center group">
                      <div className="flex items-center gap-4">
                        <div>
                          <div className="text-sm font-bold text-white uppercase leading-tight">{m.registration?.name || 'Profile Pending'}</div>
                          <div className="text-[9px] font-mono text-slate-500 uppercase tracking-tighter">{m.registration?.regNumber || m.username}</div>
                        </div>
                        {status === 'SYNCED' ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
                             <svg className="w-3 h-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                             <span className="text-[8px] font-black text-green-500 uppercase tracking-widest">Synced</span>
                          </div>
                        ) : status === 'STALE' ? (
                          <div className="flex items-center gap-1.5 px-2 py-1 bg-yellow-500/10 border border-yellow-500/20 rounded-full">
                             <svg className="w-3 h-3 text-yellow-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                             <span className="text-[8px] font-black text-yellow-500 uppercase tracking-widest">Update Available</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-800 border border-slate-700 rounded-full">
                             <svg className="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                             <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Pending Issue</span>
                          </div>
                        )}
                      </div>
                      <button onClick={() => handleRemoveStudentFromGroup(group.id, m.username)} className="text-red-500/50 hover:text-red-500 p-2 rounded-lg hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex-1 flex flex-col min-h-0 bg-slate-950/20">
              <div className="p-6 space-y-4">
                <h4 className="text-[10px] font-black text-purple-500 uppercase tracking-[0.2em]">Add Recipient (Student/Council)</h4>
                <div className="relative"><input type="text" placeholder="Search by name, ID, or email..." value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-slate-900 border border-slate-800 p-4 rounded-xl text-white text-xs outline-none focus:border-purple-500"/></div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-2 custom-scrollbar">
                {eligibleRecipients.map(s => (
                  <button key={s.username} onClick={() => handleAddStudentToGroup(group.id, s.username)} className="w-full bg-slate-900/50 border border-slate-800 p-3 rounded-xl flex justify-between items-center hover:bg-purple-600/10 hover:border-purple-500/30 transition-all text-left">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-white uppercase leading-tight truncate">{s.registration?.name || 'Profile Pending'}</div>
                        <div className="text-[8px] font-mono text-slate-600 uppercase tracking-tighter truncate">{s.registration?.regNumber || s.username}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-widest border ${s.type === 'student' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' : 'bg-purple-500/10 border-purple-500/20 text-purple-500'}`}>{s.type === 'student' ? 'Student' : 'Council'}</span>
                        {!s.registration && <span className="text-[7px] font-bold text-orange-500 uppercase italic">Init Req.</span>}
                      </div>
                    </div>
                    <svg className="w-4 h-4 text-purple-500 shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="p-8 border-t border-slate-800 bg-slate-950 flex justify-between items-center">
            <button onClick={() => handleDeleteGroup(group.id, group.name)} className="text-red-500 text-[10px] font-black uppercase tracking-widest hover:underline">Destroy Group</button>
            <div className="flex gap-4">
              <button onClick={onClose} className="px-8 py-3 bg-slate-800 text-slate-300 rounded-xl font-black text-[10px] uppercase tracking-widest">Close</button>
              <button onClick={() => { if (handleIssueGroupCerts(group)) { setTimeout(onClose, 50); } }} disabled={group.studentUsernames.length === 0} className={`px-10 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl transition-all flex items-center gap-2 ${hasStaleRecords ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-yellow-900/40' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/40'} disabled:opacity-50`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>{hasStaleRecords ? 'Sync & Update Batch' : 'Issue Batch Certificates'}</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const isUserFullAdmin = (u: User) => {
    if (u.type === 'admin') return true;
    const role = u.registration?.teamRole;
    return role === 'Admin' || role === 'President' || role === 'Vice President' || role === 'Finance Lead' || role === 'Faculty Coordinator' || role === 'Student Coordinator';
  };

  const canModifyRole = (targetUser: User) => {
    if (targetUser.username === user.username) return false;
    if (user.type === 'admin') return true;
    const myRole = user.registration?.teamRole;
    const targetRole = targetUser.registration?.teamRole || 'Member';
    const myRank = myRole ? roleHierarchy[myRole] : 99;
    const targetRank = roleHierarchy[targetRole];
    if (myRole === 'Student Coordinator') {
        const boardRoles = ['Admin', 'Faculty Coordinator', 'President', 'Vice President', 'Finance Lead', 'Student Coordinator'];
        return !boardRoles.includes(targetRole);
    }
    return myRank < targetRank;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      {inspectUser && <UserDetailCard user={inspectUser} onClose={() => setInspectUser(null)} />}
      {inspectGroup && <GroupDetailCard group={eventGroups.find(g => g.id === inspectGroup.id) || inspectGroup} onClose={() => setInspectGroup(null)} />}
      {templateEditingGroup && <Certificate key={`template-${templateEditingGroup.id}`} clubStats={clubStats} onClose={() => setTemplateEditingGroup(null)} canEdit={true} isTemplateEditor={true} initialEventName={templateEditingGroup.name} initialConfig={templateEditingGroup.defaultTemplate} onSaveTemplate={handleSaveGroupTemplate} clubBranding={clubBranding} />}
      {isEditingBranding && <BrandingModal onClose={() => setIsEditingBranding(false)} />}
      <AnimatePresence>
        {isCreatingGroup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-slate-900 border border-slate-800 p-10 rounded-[2.5rem] w-full max-md shadow-2xl relative">
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-8">New Event Group</h3>
              <form onSubmit={handleCreateGroup} className="space-y-6">
                <div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Event Group Name</label><input autoFocus required type="text" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="e.g. PCB Workshop Batch 1" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-blue-500 shadow-inner font-bold uppercase tracking-widest"/></div>
                <div className="flex gap-4 pt-4"><button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl">Create Group</button><button type="button" onClick={() => setIsCreatingGroup(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300">Cancel</button></div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {previewCertUser && <Certificate key={`single-${previewCertUser.username}`} user={previewCertUser} clubStats={clubStats} onClose={() => setPreviewCertUser(null)} canEdit={isHighAuthority} onSaved={() => setPreviewCertUser(null)} initialEventName={activeCertBatchName} groupId={activeCertBatchId} initialConfig={activeCertTemplate} clubBranding={clubBranding} />}
      {showBlankCert && <Certificate key="blank-cert" clubStats={clubStats} onClose={() => setShowBlankCert(false)} canEdit={isHighAuthority} clubBranding={clubBranding} />}
      {teamCertParticipants && <Certificate key={`team-batch-${activeCertBatchId}`} clubStats={clubStats} initialParticipants={teamCertParticipants} onClose={() => setTeamCertParticipants(null)} canEdit={isHighAuthority} initialEventName={activeCertBatchName} groupId={activeCertBatchId} initialConfig={activeCertTemplate} clubBranding={clubBranding} />}

      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4"><ClubLogo size="sm" /><div className="flex items-center gap-8 ml-4"><div><div className="text-[10px] font-black text-red-500 uppercase tracking-widest leading-tight">Admin Terminal</div><div className="text-white font-bold leading-tight uppercase">{user.registration?.teamRole || 'Council Head'}</div></div></div></div>
          <div className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button onClick={() => setActiveView('SCHEDULE')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'SCHEDULE' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Schedule</button>
            <button onClick={() => setActiveView('STUDENTS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'STUDENTS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Students</button>
            <button onClick={() => setActiveView('CERTIFICATES')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'CERTIFICATES' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Certificates</button>
            <button onClick={() => setActiveView('TEAM')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'TEAM' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Team</button>
            <button onClick={() => setActiveView('REQUESTS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all relative ${activeView === 'REQUESTS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Requests {requests.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[8px] flex items-center justify-center text-white font-bold border border-slate-900">{requests.length}</span>}</button>
            <button onClick={() => setActiveView('LEADERBOARDS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'LEADERBOARDS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Rounds</button>
            <button onClick={() => setActiveView('CLUB_STATS')} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'CLUB_STATS' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Stats</button>
          </div>
          <button onClick={onLogout} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg></button>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 flex-1">
        {activeView === 'SCHEDULE' && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-500 space-y-12">
            <div className="flex justify-between items-end mb-8"><div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Event Scheduler</h1><p className="text-slate-500">Configure global access windows and round metadata.</p></div><div className="flex gap-4"><button onClick={handleResetEvent} disabled={isResetting} className="bg-slate-900 border border-red-500/50 text-red-500 px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-red-500 hover:text-white transition-all flex items-center gap-2">{isResetting ? 'Terminating Modules...' : 'Reset Mission'}</button></div></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8"><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl h-full"><div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black text-white uppercase tracking-tighter">Timeline Parameters</h3>{!editingConfig && (<button onClick={() => setEditingConfig(true)} className="bg-red-600/10 text-red-500 border border-red-500/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">Modify Schedule</button>)}</div>{editingConfig ? (<div className="space-y-6"><div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Active Round Name</label><input type="text" value={tempRoundName} onChange={(e) => setTempRoundName(e.target.value)} placeholder="e.g. Morning Session" className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div><div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Mission Start Time</label><input type="datetime-local" value={tempStartTime} onChange={(e) => setTempStartTime(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div><div><label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Mission End Time</label><input type="datetime-local" value={tempEndTime} onChange={(e) => setTempEndTime(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-red-500 shadow-inner"/></div><div className="flex gap-4 pt-4"><button onClick={handleSaveConfig} className="flex-1 bg-red-600 hover:bg-red-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-red-900/20 transition-all">Apply & Save</button><button onClick={() => setEditingConfig(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300 transition-all">Cancel</button></div></div>) : (<div className="space-y-6"><div className="bg-slate-950 p-6 rounded-3xl border border-slate-800"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Active Round Name</div><div className="text-xl font-black text-blue-400">{eventConfig.roundName || 'NONE SET'}</div><div className="text-[10px] font-mono text-slate-700 mt-1 uppercase">ID: {eventConfig.roundId}</div></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="bg-slate-950 p-6 rounded-3xl border border-slate-800"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Starts</div><div className="text-sm font-mono text-white font-bold">{eventConfig.startTime ? new Date(eventConfig.startTime).toLocaleString() : 'PENDING'}</div></div><div className="bg-slate-950 p-6 rounded-3xl border border-slate-800"><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Ends</div><div className="text-sm font-mono text-red-400 font-bold">{eventConfig.endTime ? new Date(eventConfig.endTime).toLocaleString() : 'PENDING'}</div></div></div></div>)}</div><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl h-full flex flex-col justify-center"><button onClick={onStartQuest} className="group relative w-full bg-gradient-to-br from-indigo-600 to-purple-700 hover:from-indigo-500 hover:to-purple-600 text-white font-black py-8 rounded-3xl transition-all shadow-2xl shadow-indigo-900/40 uppercase tracking-[0.2em] active:scale-95 overflow-hidden">Launch Test Sequence</button></div></div>
          </div>
        )}

        {activeView === 'CERTIFICATES' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-12 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6"><div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Credentialing Hub</h1><p className="text-slate-500">Manage batches, individual issues, and the global registry.</p></div><div className="flex gap-4 bg-slate-900 p-1 rounded-2xl border border-slate-800"><button onClick={() => setCertSubView('BATCHES')} className={`px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center gap-3 ${certSubView === 'BATCHES' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>Manage Batches</button><button onClick={() => setCertSubView('REGISTRY')} className={`px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center gap-3 ${certSubView === 'REGISTRY' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>Issued Registry</button></div></div>
            <AnimatePresence mode="wait">
              {certSubView === 'BATCHES' ? (
                <motion.div key="batches" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-12"><div className="flex justify-between items-center px-1"><h2 className="text-2xl font-black text-white uppercase tracking-tighter">Event Batch Manager</h2><div className="flex gap-3"><button onClick={() => setIsCreatingGroup(true)} className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all shadow-lg flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"/></svg>New Event Batch</button><button onClick={() => setIsEditingBranding(true)} className="bg-slate-900 border border-blue-500/50 hover:bg-blue-600 hover:text-white text-blue-400 px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>Update Logos</button><button onClick={() => { setActiveCertBatchId(undefined); setActiveCertBatchName(undefined); setActiveCertTemplate(undefined); setShowBlankCert(true); }} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2">Bulk CSV</button></div></div><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">{eventGroups.map((group) => { const hasStale = group.studentUsernames.some(u => getMemberStatus(u, group) === 'STALE'); return (<div key={group.id} className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 group hover:border-purple-500/50 transition-all shadow-2xl flex flex-col justify-between min-h-[240px]"><div><div className="flex justify-between items-start mb-6"><div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-purple-500 group-hover:scale-110 transition-transform"><svg className="w-6 h-6 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg></div><div className="flex flex-col items-end gap-1"><span className="bg-slate-950 text-slate-500 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border border-slate-800">{group.studentUsernames.length} Recipients</span>{hasStale && (<span className="bg-yellow-600/10 text-yellow-500 px-2 py-0.5 rounded text-[7px] font-black uppercase tracking-widest border border-yellow-500/20 animate-pulse">Outdated Records</span>)}</div></div><h3 className="text-xl font-black text-white uppercase tracking-tighter leading-tight mb-2 group-hover:text-purple-400 transition-colors">{group.name}</h3><p className="text-slate-600 text-[9px] uppercase tracking-widest font-black">Created {new Date(group.createdAt).toLocaleDateString()}</p></div><div className="mt-8 grid grid-cols-2 gap-3"><button onClick={() => setInspectGroup(group)} className="bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">Manage Group</button><button onClick={() => handleIssueGroupCerts(group)} disabled={group.studentUsernames.length === 0} className={`${hasStale ? 'bg-yellow-600 hover:bg-yellow-500' : 'bg-purple-600 hover:bg-purple-500'} text-white py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all shadow-lg disabled:opacity-50`}>{hasStale ? 'Update Stale' : 'Issue Batch'}</button></div></div>); })}</div><div className="pt-12 border-t border-slate-800"><h2 className="text-2xl font-black text-white mb-8 uppercase tracking-tighter px-1">Individual Recognition</h2><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800"><th className="px-8 py-6">Target Identity</th><th className="px-8 py-6">Type</th><th className="px-8 py-6 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-800/50">{allUsers.filter(u => u.registration).map((u, i) => (<tr key={i} className="hover:bg-slate-800/30 transition-colors group"><td className="px-8 py-6"><div className="font-bold text-white uppercase">{u.registration?.name}</div><div className="text-[9px] font-mono text-slate-600 uppercase">{u.registration?.regNumber}</div></td><td className="px-8 py-6"><span className={`text-[9px] font-black uppercase tracking-widest ${u.type === 'student' ? 'text-blue-400' : 'text-purple-400'}`}>{u.type}</span></td><td className="px-8 py-6 text-right"><button onClick={() => { handleIssueSingle(u); }} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">Issue Single</button></td></tr>))}</tbody></table></div></div></div></motion.div>
              ) : (
                <motion.div key="registry" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8"><div className="flex flex-col md:flex-row justify-between items-end gap-6 px-1"><div className="flex-1"><h2 className="text-2xl font-black text-white uppercase tracking-tighter">Global Issued Registry</h2><p className="text-slate-500 text-sm">Authenticating technical credentials on the public network.</p></div><div className="bg-slate-900 border border-slate-800 px-5 py-2 rounded-xl text-[10px] font-black text-blue-500 uppercase tracking-widest">{filteredRegistry.length} Records Found</div></div><div className="flex flex-col md:flex-row gap-4 mb-6"><div className="flex-1 relative group"><div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg></div><input type="text" placeholder="Search by name, ID, or serial..." value={registrySearch} onChange={e => setRegistrySearch(e.target.value)} className="w-full bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white text-xs outline-none focus:border-blue-500 transition-all shadow-inner"/></div><div className="w-full md:w-64"><select value={registryFilterEvent} onChange={e => setRegistryFilterEvent(e.target.value)} className="w-full bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white text-[10px] outline-none focus:border-blue-500 font-bold uppercase tracking-widest"><option value="ALL">All Event Categories</option>{uniqueEvents.map(evt => <option key={evt} value={evt}>{evt}</option>)}</select></div></div><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800"><th className="px-8 py-6">Recipient</th><th className="px-8 py-6">Award / Event</th><th className="px-8 py-6">Serial ID</th><th className="px-8 py-6 text-right">Registry Actions</th></tr></thead><tbody className="divide-y divide-slate-800/50">{filteredRegistry.map((cert) => (<tr key={cert.id} className="hover:bg-slate-800/20 transition-colors group"><td className="px-8 py-6"><div className="font-bold text-white uppercase">{cert.recipientName}</div><div className="text-[9px] font-mono text-slate-600 uppercase">{cert.regNumber}</div></td><td className="px-8 py-6"><div className="text-[10px] font-black text-blue-500 uppercase tracking-widest leading-none mb-1">{cert.awardType || 'Achievement'}</div><div className="text-xs text-slate-300 truncate max-w-[180px] font-medium">{cert.eventName || 'Official Recognition'}</div></td><td className="px-8 py-6 font-mono text-[10px] text-slate-400">{cert.certificateNumber}</td><td className="px-8 py-6 text-right"><div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => { setActiveCertBatchId(cert.groupId); setActiveCertBatchName(cert.eventName); setActiveCertTemplate(undefined); handleEditIssuedCert(cert); }} className="p-2.5 bg-slate-800 text-blue-400 hover:text-white rounded-xl border border-slate-700 hover:border-blue-500 transition-all"><svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg></button><button onClick={() => handleDeleteIssuedCert(cert.id, cert.recipientName, cert.regNumber)} className="p-2.5 bg-slate-800 text-red-400 hover:text-white rounded-xl border border-slate-700 border-red-500 transition-all"><svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button></div></td></tr>))}</tbody></table></div></div></motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {activeView === 'STUDENTS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500">
            <div className="mb-10 flex justify-between items-end"><div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Student Registry</h1><p className="text-slate-500">{canAccessStudentRegistry ? `Total: ${studentUsers.length} authenticated.` : 'Access to high-level identity data is restricted.'}</p></div></div>
            {canAccessStudentRegistry ? (
              <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800"><th className="px-8 py-6">Identity</th><th className="px-8 py-6">Reg Number</th><th className="px-8 py-6">Batch</th><th className="px-8 py-6 text-right">Verification</th></tr></thead><tbody className="divide-y divide-slate-800/50">{studentUsers.map((u, i) => (<tr key={i} onClick={() => setInspectUser(u)} className="hover:bg-slate-800/30 transition-colors group cursor-pointer"><td className="px-8 py-6"><div className="font-bold text-white group-hover:text-red-400 transition-colors">{u.registration?.name || u.username}</div><div className="text-[10px] font-mono text-slate-500">{u.username}</div></td><td className="px-8 py-6 font-mono text-xs text-slate-400">{u.registration?.regNumber || 'N/A'}</td><td className="px-8 py-6 text-xs text-slate-500 uppercase">{u.registration?.batch || 'N/A'}</td><td className="px-8 py-6 text-right">{u.registration ? (<span className="bg-green-600/10 text-green-500 border border-green-500/20 px-3 py-1 rounded-full text-[9px] font-black uppercase">Verified</span>) : (<span className="bg-slate-800 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">Pending Init</span>)}</td></tr>))}</tbody></table></div></div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-20 shadow-2xl text-center flex flex-col items-center justify-center space-y-6">
                <div className="w-20 h-20 bg-red-900/20 border border-red-500/30 rounded-full flex items-center justify-center text-3xl">🚫</div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Access Restricted</h3>
                <div className="p-4 bg-red-900/10 border border-red-500/20 rounded-2xl max-w-md">
                   <p className="text-[10px] font-black text-red-500 uppercase tracking-widest leading-relaxed">Modification Restricted: Higher Executive Authority Required to Access the Student Database.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {activeView === 'TEAM' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6"><div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Council Operations</h1><p className="text-slate-500">Management & Coordination Terminal.</p></div><div className="flex flex-col md:flex-row items-center gap-4 w-full lg:w-auto"><div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800 w-full md:w-auto"><button onClick={() => setTeamSubView('ROSTER')} className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2 ${teamSubView === 'ROSTER' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>Member Roster</button><button onClick={() => setTeamSubView('AVAILABILITY')} className={`px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all flex items-center gap-2 ${teamSubView === 'AVAILABILITY' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>Sync Grid</button></div><div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 w-full md:w-auto"><div className="px-3 py-2 text-[9px] font-black text-slate-600 uppercase tracking-widest flex items-center">Scope:</div><select value={selectedDeptFilter} onChange={(e) => setSelectedDeptFilter(e.target.value)} className="bg-slate-950 text-white text-[9px] font-black uppercase tracking-widest p-2 rounded-lg outline-none border border-slate-800"><option value="ALL">Total Council</option><option value="BOARD">Executive Board</option>{teams.map(t => <option key={t.id} value={t.name}>{t.name} Dept</option>)}</select></div></div></div>
            {teamSubView === 'ROSTER' ? (<div className="grid grid-cols-1 lg:grid-cols-4 gap-8"><div className="lg:col-span-3"><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl animate-in fade-in slide-in-from-right duration-500"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800"><th className="px-8 py-6">Name</th><th className="px-8 py-6">Team</th><th className="px-8 py-6">Role</th><th className="px-8 py-6 text-right">Credentials</th></tr></thead><tbody className="divide-y divide-slate-800/50">{teamUsers.map((u, i) => (<tr key={i} className="hover:bg-slate-800/30 transition-colors group"><td onClick={() => setInspectUser(u)} className="px-8 py-6 cursor-pointer"><div className="font-bold text-white group-hover:text-purple-400 transition-colors">{u.registration?.name || u.username}</div></td><td className="px-8 py-6"><span className="bg-purple-600/10 text-purple-400 border border-purple-500/20 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">{isUserFullAdmin(u) ? 'Executive Board' : (u.registration?.teamName || 'Unassigned')}</span></td><td className="px-8 py-6"><select value={u.registration?.teamRole || 'Member'} onChange={(e) => handleUpdateRole(u.username, e.target.value as TeamRole, u.type)} disabled={!canModifyRole(u)} className={`bg-slate-950 text-white text-[9px] font-black uppercase tracking-widest p-2 rounded-lg outline-none border border-slate-800 ${!canModifyRole(u) ? 'opacity-50 cursor-not-allowed' : ''}`}><option value="Admin">Admin</option><option value="Faculty Coordinator">Faculty Coordinator</option><option value="President">President</option><option value="Vice President">Vice President</option><option value="Finance Lead">Finance Lead</option><option value="Finance Co-Lead">Finance Co-Lead</option><option value="Recruitment Lead">Recruitment Lead</option><option value="Recruitment Co-Lead">Recruitment Co-Lead</option><option value="Student Coordinator">Student Coordinator</option><option value="Lead">Lead</option><option value="Co-Lead">Co-Lead</option><option value="Core Member">Core Member</option><option value="Member">Member</option></select></td><td className="px-8 py-6 text-right">{u.registration && (<button onClick={() => { handleIssueSingle(u); }} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"><svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg></button>)}</td></tr>))}</tbody></table></div></div></div><div className="space-y-8"><div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-8 shadow-xl"><h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 border-b border-slate-800 pb-4 flex justify-between items-center">Dept. Registry <span className="text-[9px] text-blue-500">{teams.length}</span></h3><div className="space-y-3 max-h-[400px] overflow-y-auto no-scrollbar pr-1 mb-6">{teams.map(t => (<div key={t.id} className="bg-slate-950/50 p-3 rounded-xl border border-slate-800 group transition-all hover:border-slate-600">{editingTeamId === t.id ? (<div className="flex gap-2"><input autoFocus type="text" value={editingTeamName} onChange={e => setEditingTeamName(e.target.value)} className="flex-1 bg-slate-900 border border-blue-500/50 text-[10px] p-2 rounded outline-none text-white font-mono"/><button onClick={() => handleUpdateTeamName(t.id)} className="text-green-500 hover:text-green-400"><svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg></button><button onClick={() => setEditingTeamId(null)} className="text-slate-600 hover:text-slate-400"><svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div>) : (<div className="flex justify-between items-center"><span className="text-[10px] font-black text-slate-300 uppercase truncate pr-4">{t.name}</span><div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => handleCreateTeamGroup(t.name)} className="text-green-500 hover:text-green-400 p-1" title="Create Event Group for this Team"><svg className="w-3.5 h-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg></button><button onClick={() => { setEditingTeamId(t.id); setEditingTeamName(t.name); }} className="text-blue-500 hover:text-blue-400 p-1"><svg className="w-3.5 h-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg></button><button onClick={() => handleDeleteTeam(t.id, t.name)} className="text-red-600 hover:text-red-500 p-1"><svg className="w-3.5 h-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button></div></div>)}</div>))}</div><form onSubmit={handleAddTeam} className="space-y-4"><input type="text" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. Media, PR..." className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white outline-none focus:border-red-500 text-[11px] font-mono shadow-inner"/><button type="submit" className="w-full bg-red-600 hover:bg-red-500 py-3 rounded-xl font-black text-[9px] uppercase tracking-widest text-white">Authorize Dept.</button></form></div></div></div>) : (<div className="space-y-8 animate-in fade-in slide-in-from-left duration-500"><div className="flex items-center justify-between px-2 mb-4"><h2 className="text-xl font-black text-white uppercase tracking-widest">{selectedDeptFilter === 'ALL' ? 'Global Council Availability' : selectedDeptFilter === 'BOARD' ? 'Executive Board Availability' : `${selectedDeptFilter} Dept Availability`}</h2><div className="flex items-center gap-2"><span className="text-[9px] font-black text-slate-500 uppercase">Live Heatmap</span><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div></div></div><TeamAvailabilityGrid members={teamUsers} /></div>)}
          </div>
        )}

        {activeView === 'REQUESTS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500"><div className="mb-10 flex justify-between items-end"><div><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Council Requests</h1><p className="text-slate-500">Review pending member applications.</p></div></div><div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-slate-950/50 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-800"><th className="px-8 py-6">Applicant</th><th className="px-8 py-6">Target Dept</th><th className="px-8 py-6 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-800/50">{requests.map((req, i) => (<tr key={i} className="hover:bg-slate-800/30 transition-colors group"><td className="px-8 py-6"><div className="font-bold text-white">{req.name}</div><div className="text-[10px] font-mono text-slate-500">{req.username}</div></td><td className="px-8 py-6"><span className="bg-blue-600/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-[8px] font-black uppercase">{req.teamName}</span></td><td className="px-8 py-6 text-right"><div className="flex gap-2 justify-end"><button onClick={() => onAcceptRequest(req.id)} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-[9px] font-black uppercase">Accept</button><button onClick={() => onDeclineRequest(req.id)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 px-4 py-2 rounded-lg text-[9px] font-black uppercase">Decline</button></div></td></tr>))}</tbody></table></div></div></div>
        )}

        {activeView === 'LEADERBOARDS' && (
          <div className="animate-in fade-in slide-in-from-bottom duration-500 space-y-12"><div className="mb-8"><h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Round Registry</h1><p className="text-slate-500">Select a competition cycle to view performance logs.</p></div><div className="grid grid-cols-1 lg:grid-cols-4 gap-8"><div className="space-y-2 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">{availableRounds.map((r) => (<button key={r.id} onClick={() => handleSelectRound(r)} className={`w-full p-5 rounded-2xl text-left border transition-all ${exploreRoundId === r.id ? 'bg-blue-600/10 border-blue-500' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}><div className="font-bold text-sm mb-1 text-white">{r.name}</div><div className="text-[9px] font-mono text-slate-500 uppercase">ID: {r.id.slice(0, 12)}...</div></button>))}</div><div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl min-h-[600px] flex flex-col relative overflow-hidden">{exploreRoundId ? (<div className="space-y-8 flex-1 animate-in fade-in duration-500"><h2 className="text-4xl font-black text-white uppercase tracking-tighter">{exploreRoundName}</h2><Leaderboard entries={exploreResults} currentUsername={user.username} /></div>) : (<div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 py-20"><h3 className="text-2xl font-black text-slate-300 uppercase tracking-widest">Select a Competition Cycle</h3></div>)}</div></div></div>
        )}

        {activeView === 'CLUB_STATS' && (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom duration-500 space-y-12">
            <div className="mb-8">
              <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-tighter">Club Statistics</h1>
              <p className="text-slate-500">Update values displayed in organizational metadata.</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Active Creators</label>
                    <input 
                      disabled={!canModifyClubStats}
                      type="text" 
                      value={tempStats.activeCreators} 
                      onChange={e => setTempStats({ ...tempStats, activeCreators: e.target.value })} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono ${!canModifyClubStats && 'opacity-50 cursor-not-allowed'}`} 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Events Hosted</label>
                    <input 
                      disabled={!canModifyClubStats}
                      type="text" 
                      value={tempStats.eventsHosted} 
                      onChange={e => setTempStats({ ...tempStats, eventsHosted: e.target.value })} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono ${!canModifyClubStats && 'opacity-50 cursor-not-allowed'}`} 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Projects Made</label>
                    <input 
                      disabled={!canModifyClubStats}
                      type="text" 
                      value={tempStats.projectsMade} 
                      onChange={e => setTempStats({ ...tempStats, projectsMade: e.target.value })} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono ${!canModifyClubStats && 'opacity-50 cursor-not-allowed'}`} 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Registered Students</label>
                    <input 
                      disabled={!canModifyClubStats}
                      type="text" 
                      value={tempStats.registeredStudents} 
                      onChange={e => setTempStats({ ...tempStats, registeredStudents: e.target.value })} 
                      className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-mono ${!canModifyClubStats && 'opacity-50 cursor-not-allowed'}`} 
                    />
                  </div>
               </div>
               
               {canModifyClubStats ? (
                 <button onClick={handleSaveClubStats} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-blue-900/20 uppercase tracking-[0.2em] active:scale-95">Deploy Stats Update</button>
               ) : (
                 <div className="p-4 bg-red-900/10 border border-red-500/20 rounded-2xl text-center">
                    <p className="text-[10px] font-black text-red-500 uppercase tracking-widest">Modification Restricted: Higher Executive Authority Required</p>
                 </div>
               )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
