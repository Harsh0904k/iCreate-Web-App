
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { User, TeamRole, ClubStats, AppView } from '../types';

interface WelcomeScreenProps {
  onContinue: () => void;
  onVerifyCert: () => void;
  allUsers: User[];
  clubStats: ClubStats;
  initialView?: 'landing' | 'team' | 'about';
  currentUser?: User | null;
  onBackToDashboard?: () => void;
  onNavigate?: (view: AppView) => void;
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

const ClubLogo = ({ size = "md", className = "" }: { size?: "sm" | "md" | "lg", className?: string }) => {
  const dimensions = size === "sm" ? "w-8 h-8 md:w-10 md:h-10" : size === "md" ? "w-20 h-20 md:w-24 md:h-24" : "w-48 h-48 md:w-64 md:h-64";
  return (
    <motion.div 
      initial={{ scale: 0.5, opacity: 0, rotate: -15, filter: "blur(10px)" }}
      animate={{ scale: 1, opacity: 1, rotate: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 120, damping: 12, delay: 0.2 }}
      className={`${dimensions} ${className} relative group`}
      aria-label="iCreate - Engineering Society VIT Bhopal Logo"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_30px_rgba(59,130,246,0.8)]">
        <circle cx="50" cy="50" r="48" fill="none" stroke="#3b82f6" strokeWidth="1.5" className="opacity-80" />
        <circle cx="50" cy="50" r="45" fill="none" stroke="#d946ef" strokeWidth="1.2" className="opacity-60" />
        <line x1="10" y1="55" x2="90" y2="55" stroke="#d946ef" strokeWidth="0.8" className="opacity-50" />
        <path id="logo-top-curve" d="M 18,50 A 32,32 0 1,1 82,50" fill="transparent" />
        <text className="text-[11px] font-black tracking-[0.2em] fill-white" style={{ fontFamily: 'Inter, sans-serif' }}>
          <textPath xlinkHref="#logo-top-curve" startOffset="50%" textAnchor="middle">ICREATE</textPath>
        </text>
        <path id="logo-bottom-curve" d="M 22,62 A 28,28 0 0,0 78,62" fill="transparent" />
        <text className="text-[6px] font-bold fill-slate-300 italic" style={{ fontFamily: 'Inter, sans-serif' }}>
          <textPath xlinkHref="#logo-bottom-curve" startOffset="50%" textAnchor="middle">CONQUER YOUR IDEAS</textPath>
        </text>
        <g transform="translate(32, 34)">
          {[...Array(6)].map((_, i) => (
            <React.Fragment key={i}>
              <line x1="-4" y1={4 + i * 5} x2="0" y2={4 + i * 5} stroke="#3b82f6" strokeWidth="0.8" />
              <circle cx="-4" cy={4 + i * 5} r="0.8" fill="#3b82f6" />
              <line x1="36" y1={4 + i * 5} x2="40" y2={4 + i * 5} stroke="#3b82f6" strokeWidth="0.8" />
              <circle cx="40" cy={4 + i * 5} r="0.8" fill="#3b82f6" />
              <line x1={5.5 + i * 5} y1="-4" x2={5.5 + i * 5} y2="0" stroke="#3b82f6" strokeWidth="0.8" />
              <circle cx={5.5 + i * 5} cy="-4" r="0.8" fill="#3b82f6" />
              <line x1={5.5 + i * 5} y1="36" x2={5.5 + i * 5} y2="40" stroke="#3b82f6" strokeWidth="0.8" />
              <circle cx={5.5 + i * 5} cy="40" r="0.8" fill="#3b82f6" />
            </React.Fragment>
          ))}
          <rect x="0" y="0" width="36" height="32" rx="1" fill="#0f172a" stroke="#3b82f6" strokeWidth="1.2" />
          <text x="18" y="22" fontSize="16" fontWeight="900" textAnchor="middle" fill="#3b82f6" className="drop-shadow-[0_0_5px_rgba(59,130,246,1)]" style={{ fontFamily: 'serif' }}>I</text>
        </g>
      </svg>
    </motion.div>
  );
};

const StatCard = ({ label, value, icon, index }: { label: string, value: string, icon: string, index: number }) => (
  <motion.div 
    initial={{ opacity: 0, y: 40, scale: 0.9, filter: "blur(10px)" }}
    whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
    viewport={{ once: true }}
    transition={{ delay: 0.8 + (index * 0.1), duration: 0.8, type: "spring" }}
    whileHover={{ y: -10, scale: 1.05, transition: { duration: 0.2 } }}
    className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-4 md:p-6 rounded-2xl md:rounded-3xl group hover:border-blue-500/50 transition-all cursor-default relative overflow-hidden"
  >
    <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-10 transition-opacity"></div>
    <div className="text-2xl md:text-3xl mb-1 md:mb-2" aria-hidden="true">{icon}</div>
    <div className="text-xl md:text-3xl font-black text-white group-hover:text-blue-400 transition-colors">{value}</div>
    <div className="text-[8px] md:text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</div>
  </motion.div>
);

const SocialActionCard = ({ name, icon, gradient, glow, link, cta }: { name: string, icon: React.ReactNode, gradient: string, glow: string, link: string, cta: string }) => (
  <motion.a 
    href={link} 
    target="_blank" 
    rel="noopener noreferrer"
    whileHover={{ y: -5, scale: 1.05 }}
    whileTap={{ scale: 0.98 }}
    aria-label={`Join iCreate Engineering Society on ${name}`}
    className={`relative group overflow-hidden bg-slate-900/40 backdrop-blur-xl border border-slate-800 p-6 md:p-10 rounded-[2.5rem] flex flex-col items-center text-center transition-all ${glow}`}
  >
    <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 ${gradient}`}></div>
    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/20 to-transparent group-hover:via-blue-500 transition-all duration-500"></div>
    <div className={`mb-6 p-5 rounded-[2rem] bg-slate-950 border border-slate-800 group-hover:border-transparent transition-all duration-500 shadow-xl group-hover:scale-110`}>
      {icon}
    </div>
    <h4 className="text-white font-black uppercase text-xs md:text-sm tracking-[0.2em] mb-2">{name}</h4>
    <p className="text-slate-500 text-[9px] md:text-[11px] font-medium uppercase mb-6 tracking-widest">{cta}</p>
    <motion.div 
      className={`w-full py-3 rounded-2xl text-[9px] md:text-[11px] font-black uppercase tracking-[0.2em] text-white transition-all shadow-lg ${gradient}`}
    >
      Join Channel
    </motion.div>
  </motion.a>
);

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onContinue, onVerifyCert, allUsers, clubStats, initialView = 'landing', currentUser, onBackToDashboard, onNavigate }) => {
  const [scrolled, setScrolled] = useState(false);
  const [view, setView] = useState<'landing' | 'team' | 'about'>(initialView);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const isHeadRole = (role?: TeamRole) => {
    if (!role) return false;
    return [
      'Admin',
      'Faculty Coordinator',
      'President', 
      'Vice President', 
      'Lead', 
      'Co-Lead', 
      'Finance Lead', 
      'Finance Co-Lead',
      'Recruitment Lead',
      'Recruitment Co-Lead',
      'Student Coordinator'
    ].includes(role);
  };

  const groupedCouncil = useMemo(() => {
    const coreTeam = allUsers.filter(u => 
      (u.type === 'core-team' || u.type === 'admin') && 
      u.registration && 
      u.registration.teamRole !== 'Admin'
    );
    const groups: Record<string, User[]> = {};
    coreTeam.forEach(member => {
      const team = member.registration?.teamName || "Executive Council";
      if (!groups[team]) groups[team] = [];
      groups[team].push(member);
    });
    Object.keys(groups).forEach(teamName => {
      groups[teamName].sort((a, b) => {
        const roleA = a.registration?.teamRole || 'Member';
        const roleB = b.registration?.teamRole || 'Member';
        return (roleHierarchy[roleA] || 99) - (roleHierarchy[roleB] || 99);
      });
    });
    const sortedTeamNames = Object.keys(groups).sort((a, b) => {
      const getTeamRank = (name: string) => {
        if (name.toLowerCase().includes('faculty')) return 0;
        if (name.toLowerCase().includes('board') || name.toLowerCase().includes('head')) return 1;
        return 2;
      };
      const rankA = getTeamRank(a);
      const rankB = getTeamRank(b);
      if (rankA !== rankB) return rankA - rankB;
      const getBestRoleScore = (teamUsers: User[]) => 
        Math.min(...teamUsers.map(u => roleHierarchy[u.registration?.teamRole || 'Member'] || 99));
      return getBestRoleScore(groups[a]) - getBestRoleScore(groups[b]);
    });
    return sortedTeamNames.map(name => ({ teamName: name, members: groups[name] }));
  }, [allUsers]);

  const setAppView = (v: 'landing' | 'team' | 'about') => {
    if (onNavigate) {
       if (v === 'landing') onNavigate(AppView.WELCOME);
       else if (v === 'team') onNavigate(AppView.COUNCIL);
       else if (v === 'about') onNavigate(AppView.ABOUT);
    } else {
       setView(v);
    }
    setIsMobileMenuOpen(false);
    setTimeout(() => {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    }, 10);
  };

  const scrollToSection = (id: string) => {
    setIsMobileMenuOpen(false);
    if (view !== 'landing') {
      if (onNavigate) onNavigate(AppView.WELCOME);
      else setView('landing');
      
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.3 }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
    show: { 
      opacity: 1, 
      y: 0, 
      filter: "blur(0px)",
      transition: { type: "spring", stiffness: 100, damping: 15 }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30 overflow-x-hidden">
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.12]"></div>
        <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1], x: [0, 50, 0] }} transition={{ duration: 15, repeat: Infinity }} className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] bg-blue-600/10 blur-[150px] rounded-full" />
        <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.15, 0.1], y: [0, 100, 0] }} transition={{ duration: 12, repeat: Infinity, delay: 2 }} className="absolute bottom-0 right-0 w-[50%] h-[50%] bg-purple-600/10 blur-[150px] rounded-full" />
        
        {/* Digital Scanline */}
        <motion.div 
          animate={{ y: ["-100%", "200%"] }} 
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="absolute inset-x-0 h-[30vh] bg-gradient-to-b from-transparent via-blue-500/5 to-transparent pointer-none"
        />
      </div>

      <header>
        <motion.nav 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, type: "spring" }}
          className={`fixed top-0 left-0 w-full z-[100] transition-all duration-700 ${scrolled || view !== 'landing' ? 'bg-slate-950/90 backdrop-blur-2xl border-b border-slate-800/50 py-3 md:py-4' : 'bg-transparent py:6 md:py:10'}`}
        >
          <div className="container mx-auto flex justify-between items-center px-6">
            <div className="flex items-center gap-3 md:gap-4 cursor-pointer" onClick={() => setAppView('landing')}>
              <ClubLogo size="sm" />
              <div className="flex flex-col">
                <span className="font-black tracking-tighter text-base md:text-xl leading-none">iCreate <span className="text-blue-500">VIT Bhopal</span></span>
                <span className="text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest mt-1">Engineering Society</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex gap-10 items-center">
                <button onClick={() => scrollToSection('motive')} className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-all relative group">
                  Motive <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-500 group-hover:w-full transition-all duration-300"></span>
                </button>
                <button onClick={() => setAppView('about')} className={`text-[10px] font-black uppercase tracking-[0.3em] transition-all relative group ${view === 'about' ? 'text-blue-500' : 'text-slate-500 hover:text-white'}`}>
                  About <span className={`absolute -bottom-1 left-0 h-0.5 bg-blue-500 transition-all duration-300 ${view === 'about' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
                </button>
                <button onClick={() => setAppView('team')} className={`text-[10px] font-black uppercase tracking-[0.3em] transition-all relative group ${view === 'team' ? 'text-blue-500' : 'text-slate-500 hover:text-white'}`}>
                  Council <span className={`absolute -bottom-1 left-0 h-0.5 bg-blue-500 transition-all duration-300 ${view === 'team' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
                </button>
                <button onClick={onVerifyCert} className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-blue-500 transition-all relative group">
                  Verify <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-500 group-hover:w-full transition-all duration-300"></span>
                </button>
                <button onClick={() => scrollToSection('join')} className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-all relative group">
                  Join Us <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-500 group-hover:w-full transition-all duration-300"></span>
                </button>
                <motion.button 
                  whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(37,99,235,0.4)" }} 
                  whileTap={{ scale: 0.95 }} 
                  onClick={currentUser ? onBackToDashboard : onContinue} 
                  className="px-8 py-2.5 bg-blue-600 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-xl shadow-blue-500/20"
                >
                  {currentUser ? 'Dashboard' : 'Login'}
                </motion.button>
              </div>

              <div className="flex md:hidden items-center gap-2">
                <motion.button onClick={onVerifyCert} className="px-5 py-2 border border-slate-700 text-slate-400 text-[9px] font-black uppercase tracking-widest rounded-full">Verify</motion.button>
                <motion.button onClick={currentUser ? onBackToDashboard : onContinue} className="px-5 py-2 bg-blue-600 text-white text-[9px] font-black uppercase tracking-widest rounded-full">
                  {currentUser ? 'Dash' : 'Login'}
                </motion.button>
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-slate-400" aria-label="Toggle Navigation Menu">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMobileMenuOpen ? "M6 18L18 6" : "M4 6h16M4 12h16M4 18h16"}/></svg>
                </button>
              </div>
            </div>
          </div>
        </motion.nav>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: '100%' }}
            className="fixed inset-0 z-[90] bg-slate-950/98 backdrop-blur-3xl md:hidden flex flex-col p-8 pt-24"
          >
            <div className="space-y-8">
              <button onClick={() => scrollToSection('motive')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors text-left">The Motive</button>
              <button onClick={() => setAppView('about')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors text-left">Information</button>
              <button onClick={() => setAppView('team')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors text-left">The Council</button>
              <button onClick={() => { setIsMobileMenuOpen(false); onVerifyCert(); }} className="block text-4xl font-black text-blue-400 uppercase tracking-tighter hover:text-white transition-colors text-left">Verify Cert</button>
              <button onClick={() => scrollToSection('join')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors text-left">Join Ranks</button>
              <button onClick={currentUser ? onBackToDashboard : onContinue} className="block text-4xl font-black text-blue-500 uppercase tracking-tighter text-left">
                {currentUser ? 'Go To Terminal' : 'Login'}
              </button>
            </div>
            <div className="mt-auto pt-10 border-t border-slate-900 flex justify-between items-center">
              <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">iCreate: Engineering Society VIT Bhopal</div>
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div key="landing" initial="hidden" animate="show" exit="hidden" variants={containerVariants} className="duration-1000">
            <section className="relative pt-40 pb-20 md:pt-72 md:pb-48 px-4 md:px-6 flex flex-col items-center">
              <motion.div variants={itemVariants} className="mb-12 md:mb-16"><ClubLogo size="lg" /></motion.div>

              <motion.div variants={containerVariants} className="container mx-auto text-center relative z-10">
                <motion.div variants={itemVariants} className="inline-flex items-center gap-3 px-5 py-2 mb-10 rounded-full bg-blue-500/5 border border-blue-500/10 text-[9px] md:text-[11px] font-black tracking-[0.4em] text-blue-500 uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                  Official Club in VIT Bhopal
                </motion.div>
                
                <motion.h1 variants={itemVariants} className="text-6xl md:text-9xl lg:text-[12rem] font-black text-white mb-10 md:mb-14 tracking-tighter leading-[0.8] uppercase">
                  VIT <span className="text-blue-500">BHOPAL.</span><br/>
                  <motion.span 
                    animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                    style={{ backgroundSize: "200% auto" }}
                    className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-600"
                  >
                    ICREATE.
                  </motion.span>
                </motion.h1>

                <motion.p variants={itemVariants} className="text-base md:text-2xl text-slate-500 font-bold max-w-3xl mx-auto mb-16 md:mb-20 leading-relaxed italic lowercase tracking-tight">
                  Discover the <span className="text-white font-black not-italic uppercase">engineering society of VIT Bhopal</span> - where technology meets elite innovation
                </motion.p>

                <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-5 md:gap-8 justify-center">
                  <motion.button 
                    whileHover={{ scale: 1.05, y: -5, boxShadow: "0 20px 40px rgba(37,99,235,0.3)" }} 
                    whileTap={{ scale: 0.98 }} 
                    onClick={currentUser ? onBackToDashboard : onContinue} 
                    className="px-10 md:px-14 py-6 md:py-8 bg-white text-slate-950 font-black rounded-2xl md:rounded-[2.5rem] text-xs md:text-base uppercase tracking-[0.3em] shadow-2xl flex items-center justify-center gap-5 group transition-all"
                  >
                    {currentUser ? 'Return to Grid' : 'Login to Quest'} 
                    <svg className="w-5 h-5 md:w-6 md:h-6 group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </motion.button>
                  <motion.button 
                    whileHover={{ scale: 1.05, y: -5, background: "rgba(30, 41, 59, 0.8)" }} 
                    whileTap={{ scale: 0.98 }} 
                    onClick={onVerifyCert} 
                    className="px-10 md:px-14 py-6 md:py-8 bg-slate-900/40 backdrop-blur-2xl border border-slate-800 text-slate-400 font-black rounded-2xl md:rounded-[2.5rem] text-xs md:text-base uppercase tracking-[0.3em] hover:text-white transition-all flex items-center justify-center gap-4"
                  >
                    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                    Verify Certificate
                  </motion.button>
                </motion.div>
              </motion.div>

              <div className="container mx-auto mt-32 md:mt-48 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-10 px-6">
                <StatCard index={0} icon="⚡" label="Active Creators" value={clubStats.activeCreators} />
                <StatCard index={1} icon="🏗️" label="Events Hosted" value={clubStats.eventsHosted} />
                <StatCard index={2} icon="🏆" label="Projects Made" value={clubStats.projectsMade} />
                <StatCard index={3} icon="🌐" label="VIT Bhopal Students" value={clubStats.registeredStudents} />
              </div>
            </section>

            <section id="motive" className="py-32 md:py-56 px-6 bg-slate-900/10 relative">
              <div className="container mx-auto text-center">
                <div className="max-w-5xl mx-auto">
                  <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-12">The iCreate Core Directives</motion.div>
                  <motion.h2 initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }} whileInView={{ opacity: 1, scale: 1, filter: "blur(0px)" }} viewport={{ once: true }} className="text-5xl md:text-9xl font-black text-white mb-16 md:mb-24 tracking-tighter leading-none uppercase">ABSOLUTE <span className="text-slate-700 italic">PRECISION.</span></motion.h2>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 md:gap-20 text-left items-center">
                     <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: "spring" }} className="space-y-10">
                        <p className="text-2xl md:text-4xl font-medium text-slate-300 italic leading-tight">"At iCreate, we are dedicated to <span className="text-white font-black border-b-4 border-blue-600/30">technical excellence</span> by delivering impact."</p>
                        <p className="text-slate-500 text-lg md:text-xl leading-relaxed font-medium">Our methodology is rooted in relentless iteration. As a leading community at <span className="text-white font-black uppercase">VIT Bhopal University</span>, we provide the infrastructure for engineers to transcend limitations and build world-class tech.</p>
                     </motion.div>
                     <motion.div initial={{ opacity: 0, x: 50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ type: "spring" }} className="bg-slate-950 border border-slate-800 p-10 md:p-16 rounded-[3rem] md:rounded-[5rem] relative overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.5)]">
                        <div className="absolute top-0 left-0 w-3 h-full bg-blue-600" />
                        <div className="space-y-10">
                           {[{ label: "IDEATE", desc: "Constructing radical solutions from first principles." }, { label: "HARDEN", desc: "Refining prototypes into mission-ready hardware." }, { label: "OPERATE", desc: "Deploying high-fidelity systems to the VITB network." }].map((item, idx) => (
                             <div key={idx} className="flex gap-6 items-start group">
                                <span className="font-mono text-blue-500 font-black opacity-30 text-lg group-hover:opacity-100 transition-opacity" aria-hidden="true">0{idx+1}</span>
                                <div><h4 className="text-white font-black text-sm uppercase tracking-[0.2em] mb-2">{item.label}</h4><p className="text-slate-500 text-sm md:text-base font-medium leading-relaxed">{item.desc}</p></div>
                             </div>
                           ))}
                        </div>
                     </motion.div>
                  </div>
                </div>
              </div>
            </section>

            <section id="join" className="py-32 md:py-56 px-6 relative bg-slate-950">
               <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-px bg-gradient-to-r from-transparent via-slate-800 to-transparent"></div>
               <div className="container mx-auto">
                  <div className="text-center mb-24 md:mb-32">
                     <motion.div initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="inline-block px-6 py-2 mb-10 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-[0.5em]">Sync with iCreate Society</motion.div>
                     <h2 className="text-6xl md:text-9xl font-black text-white mb-10 tracking-tighter uppercase leading-none">Join <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500 italic">Us.</span></h2>
                     <p className="text-slate-500 text-lg md:text-2xl max-w-2xl mx-auto font-medium leading-relaxed">Expand your engineering horizons at <span className="text-white font-black">iCreate - VIT Bhopal's Engineering Society</span>. Connect with the brightest minds.</p>
                  </div>
                  
                  <motion.div 
                     variants={containerVariants} 
                     initial="hidden" 
                     whileInView="show" 
                     viewport={{ once: true }}
                     className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 max-w-7xl mx-auto"
                  >
                     <SocialActionCard 
                        name="Instagram" 
                        link="https://www.instagram.com/icreate_vitb/" 
                        cta="Visual Logs & Event Updates" 
                        gradient="bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500" 
                        glow="hover:shadow-[0_0_80px_rgba(236,72,153,0.25)]" 
                        icon={<svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>} 
                     />
                     <SocialActionCard 
                        name="WhatsApp" 
                        link="https://chat.whatsapp.com/HUGLDVq0bY2D0YqXXCXWRo" 
                        cta="Active Society Discussions" 
                        gradient="bg-gradient-to-br from-green-500 to-emerald-700" 
                        glow="hover:shadow-[0_0_80px_rgba(16,185,129,0.25)]" 
                        icon={<svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-12.05z"/></svg>} 
                     />
                     <SocialActionCard 
                        name="LinkedIn" 
                        link="https://www.linkedin.com/company/icreate-vit-bhopal" 
                        cta="Professional Network & Hiring" 
                        gradient="bg-gradient-to-br from-blue-700 to-indigo-800" 
                        glow="hover:shadow-[0_0_80px_rgba(37,99,235,0.25)]" 
                        icon={<svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.761 0 5-2.239 5-5v-14c0-2.761-2.239-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>} 
                     />
                  </motion.div>
               </div>
            </section>
          </motion.div>
        ) : view === 'team' ? (
          <motion.div key="team" initial={{ opacity: 0, filter: "blur(20px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(20px)" }} className="pt-40 md:pt-56 pb-24 px-6 min-h-[80vh]">
            <section className="container mx-auto">
               <div className="text-center mb-24 md:mb-32">
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-block px-5 py-2 mb-8 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-[0.4em]">Administrative Infrastructure</motion.div>
                  <h2 className="text-6xl md:text-9xl font-black text-white mb-8 tracking-tighter uppercase leading-none">Council <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-400 italic">Roster</span></h2>
                  <p className="text-slate-500 text-lg md:text-2xl max-w-3xl mx-auto font-medium leading-relaxed">The minds leading <span className="text-white">iCreate society in VIT Bhopal</span></p>
               </div>
               <div className="space-y-24 md:space-y-36">
                 {groupedCouncil.map((team, tIdx) => (
                   <div key={tIdx} className="space-y-12 md:space-y-16">
                     <div className="flex items-center gap-6">
                        <div className="h-0.5 flex-1 bg-gradient-to-r from-transparent to-slate-800"></div>
                        <h3 className="text-xl md:text-3xl font-black text-white uppercase tracking-[0.4em] px-8 py-3 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl whitespace-nowrap">{team.teamName}</h3>
                        <div className="h-0.5 flex-1 bg-gradient-to-l from-transparent to-slate-800"></div>
                     </div>
                     <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
                       {team.members.map((member, i) => {
                         const isFemale = member.registration?.gender === 'Female';
                         const themeColor = isFemale ? 'pink' : 'blue';
                         
                         return (
                           <motion.div key={i} variants={itemVariants} className="group relative">
                             <div className={`absolute inset-0 bg-${themeColor}-600/5 blur-3xl rounded-[4rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700`}></div>
                             <div className={`relative bg-slate-900 border border-slate-800 p-10 md:p-14 rounded-[3.5rem] h-full flex flex-col transition-all duration-500 group-hover:-translate-y-3 group-hover:border-${themeColor}-500/30 group-hover:shadow-[0_40px_80px_rgba(0,0,0,0.4)] overflow-hidden`}>
                               <div className="flex justify-between items-start mb-10">
                                 <motion.div 
                                   whileHover={{ rotate: [0, -10, 10, 0] }} 
                                   className={`w-20 h-20 md:w-24 md:h-24 rounded-[2rem] md:rounded-[2.5rem] bg-slate-800 border border-slate-700 flex items-center justify-center text-5xl group-hover:bg-${themeColor}-600 group-hover:text-white transition-all duration-700`}
                                 >
                                   {isFemale ? '👧' : '👦'}
                                 </motion.div>
                                 <div className={`bg-${themeColor}-600/10 text-${themeColor}-500 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.2em] border border-${themeColor}-500/10`}>Authenticated</div>
                               </div>
                               <h3 className="text-2xl md:text-3xl font-black mb-2 tracking-tight uppercase transition-colors text-white">
                                 {member.registration?.name}
                               </h3>
                               <div className="flex flex-col gap-2 mb-10">
                                  <div className={`text-${themeColor}-500 text-[10px] md:text-[11px] font-black uppercase tracking-[0.3em]`}>{member.registration?.teamName} Sector</div>
                                  <div className={`text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded border inline-block w-fit ${isHeadRole(member.registration?.teamRole) ? 'text-red-500 border-red-500/30' : 'text-slate-400 border-slate-700'}`}>{member.registration?.teamRole || 'Member'}</div>
                               </div>
                               <div className="bg-slate-950/80 p-6 md:p-8 rounded-[2rem] border border-slate-800/50 space-y-4 font-mono text-[10px] md:text-[11px] text-slate-500 flex-1">
                                  <div className="flex justify-between border-b border-slate-800/50 pb-3"><span className="uppercase text-slate-600 font-black">Serial_ID:</span><span className="text-slate-200">{member.registration?.regNumber}</span></div>
                                  <div className="flex flex-col gap-2"><span className="uppercase text-slate-600 font-black">Transmission_Key:</span><span className={`text-${themeColor}-400 truncate font-bold`}>{member.username}</span></div>
                               </div>
                             </div>
                           </motion.div>
                         );
                       })}
                     </motion.div>
                   </div>
                 ))}
               </div>
               <div className="mt-32 md:mt-48 text-center">
                 <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : () => setAppView('landing')} className="px-12 md:px-16 py-5 md:py-7 bg-slate-900 border border-slate-800 text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] md:text-xs hover:text-white hover:border-slate-600 transition-all rounded-3xl flex items-center gap-5 mx-auto group">
                   <svg className="w-5 h-5 md:w-6 md:h-6 rotate-180 group-hover:-translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                   {currentUser ? 'Return to Terminal' : 'Login to Entry'}
                 </motion.button>
               </div>
            </section>
          </motion.div>
        ) : (
          <motion.div key="about" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="pt-40 md:pt-56 pb-24 px-6 min-h-[80vh]">
            <section className="container mx-auto">
              <div className="max-w-6xl mx-auto space-y-20 md:space-y-32 text-center">
                <header>
                  <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block px-5 py-2 mb-10 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-[0.4em]">Organization Manifest</motion.div>
                  <h2 className="text-6xl md:text-[10rem] font-black text-white mb-10 tracking-tighter uppercase leading-[0.8]">iCreate:<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500 italic">Engineering Society.</span></h2>
                  <p className="text-slate-500 text-lg md:text-3xl font-medium mt-10 max-w-3xl mx-auto leading-relaxed">Defining the next generation of hardware-driven engineering at <span className="text-white">VIT Bhopal University</span>.</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 md:gap-32 items-start text-left">
                  <div className="space-y-12 md:space-y-16">
                    <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="space-y-10">
                      <p className="text-2xl md:text-3xl font-medium text-slate-300 leading-tight">iCreate is the hub for <span className="text-white font-black underline decoration-blue-500/50 underline-offset-8">technical excellence</span> at VIT Bhopal.</p>
                      <p className="text-slate-500 text-lg md:text-xl leading-relaxed font-medium">Our operational focus encompasses the entire engineering stack: from low-level embedded systems and custom PCB architecture to high-level digital twins and industrial IoT integration. We are a community dedicated to the students of <span className="text-white font-bold">VIT Bhopal</span>.</p>
                    </motion.div>
                    <div className="space-y-10">
                      <div className="flex items-center gap-5 mb-4"><div className="h-0.5 flex-1 bg-slate-900"></div><span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em]">Global Uplink</span><div className="h-0.5 flex-1 bg-slate-900"></div></div>
                      <motion.div 
                         variants={containerVariants} 
                         initial="hidden" animate="show" className="grid grid-cols-3 gap-6 md:gap-10"
                      >
                         <SocialActionCard name="Instagram" link="https://www.instagram.com/icreate_vitb/" cta="Visual Feed" gradient="bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500" glow="hover:shadow-[0_0_50px_rgba(236,72,153,0.3)]" icon={<svg className="w-8 h-8 md:w-10 md:h-10 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>} />
                         <SocialActionCard name="LinkedIn" link="https://www.linkedin.com/company/icreate-vit-bhopal" cta="Network" gradient="bg-gradient-to-br from-blue-700 to-indigo-800" glow="hover:shadow-[0_0_50px_rgba(37,99,235,0.3)]" icon={<svg className="w-8 h-8 md:w-10 md:h-10 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.761 0 5-2.239 5-5v-14c0-2.761-2.239-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>} />
                         <SocialActionCard name="WhatsApp" link="https://chat.whatsapp.com/HUGLDVq0bY2D0YqXXCXWRo" cta="Active Ops" gradient="bg-gradient-to-br from-green-500 to-emerald-700" glow="hover:shadow-[0_0_10px_rgba(16,185,129,0.3)]" icon={<svg className="w-8 h-8 md:w-10 md:h-10 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-12.05z"/></svg>} />
                      </motion.div>
                    </div>
                  </div>
                  <div className="space-y-10 md:space-y-16">
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-slate-900 border border-slate-800 p-8 md:p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
                      <div className="absolute -top-10 -right-10 opacity-5 group-hover:opacity-10 transition-opacity"><ClubLogo size="lg" /></div>
                      <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-[0.2em] mb-10 flex items-center gap-4"><div className="w-3 h-3 rounded-full bg-purple-600 animate-pulse"></div>VIT Bhopal Support</h3>
                      <div className="p-8 bg-slate-950 rounded-[2.5rem] border border-slate-800 transition-all group-hover:border-purple-500/30">
                        <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">Faculty Coordinator</div>
                        <div className="text-2xl font-black text-white mb-2">{clubStats.facultyName || 'Awaiting Sync'}</div>
                        <div className="text-sm font-mono text-purple-400 lowercase truncate font-bold">{clubStats.facultyEmail || 'secure_channel_offline'}</div>
                      </div>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="bg-slate-900 border border-slate-800 p-8 md:p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
                      <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-[0.2em] mb-10 flex items-center gap-4"><div className="w-3 h-3 rounded-full bg-blue-600 animate-pulse"></div>Organizational Pillars</h3>
                      <div className="space-y-4">
                        <div className="p-8 bg-slate-950 rounded-[2.5rem] border border-slate-800 transition-all group-hover:border-blue-500/30">
                          <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">Club Founder</div>
                          <div className="text-xl font-black text-white">Harsh Kumar</div>
                          <div className="text-[10px] font-mono text-slate-500 mt-1 uppercase">23BAI10509</div>
                          <div className="text-[10px] font-mono text-blue-400/60 lowercase">harshpvt09@gmail.com</div>
                          <div className="text-xs font-mono text-blue-500 mt-3 font-bold tracking-widest">FOUNDING ARCHITECT</div>
                        </div>
                        <div className="p-8 bg-slate-950 rounded-[2.5rem] border border-slate-800 transition-all group-hover:border-indigo-500/30">
                          <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">Website Architect</div>
                          <div className="text-xl font-black text-white">Harsh Kumar</div>
                          <div className="text-[10px] font-mono text-slate-500 mt-1 uppercase">23BAI10509</div>
                          <div className="text-[10px] font-mono text-indigo-400/60 lowercase">harshpvt09@gmail.com</div>
                          <div className="text-xs font-mono text-indigo-500 mt-3 font-bold tracking-widest">PLATFORM DEVELOPER</div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </div>
                <div className="mt-20 md:mt-32 text-center">
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : () => setAppView('landing')} className="px-14 md:px-20 py-6 md:py-8 bg-slate-900 border border-slate-800 text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] md:text-xs hover:text-white transition-all rounded-full flex items-center gap-5 mx-auto group">
                    <svg className="w-6 h-6 rotate-180 group-hover:-translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    {currentUser ? 'Return to Grid' : 'Login to iCreate Society'}
                  </motion.button>
                </div>
              </div>
            </section>
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      <footer className="pt-32 md:pt-48 pb-16 md:pb-24 px-6 border-t border-slate-900 bg-slate-950 relative overflow-hidden">
        <div className="container mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-start mb-20 md:mb-32 gap-20">
            <div className="max-w-xl text-center lg:text-left mx-auto lg:mx-0">
              <div className="flex items-center justify-center lg:justify-start gap-5 mb-10">
                <ClubLogo size="sm" />
                <span className="font-black tracking-tighter text-2xl md:text-4xl uppercase">iCreate <span className="text-blue-500 italic">VIT Bhopal</span></span>
              </div>
              <p className="text-slate-500 text-lg md:text-2xl leading-relaxed font-medium">The technical community of <span className="text-white font-black">VIT Bhopal University</span>. Constructing the systems of tomorrow, one orbital pass at a time.</p>
              
              <div className="mt-12 flex justify-center lg:justify-start">
                 <button 
                  onClick={onVerifyCert}
                  className="px-8 py-3 border border-slate-800 bg-slate-900/50 hover:bg-blue-600/10 hover:border-blue-500/50 rounded-2xl flex items-center gap-4 group transition-all"
                  aria-label="Verify Certificate - iCreate Engineering Society"
                 >
                    <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                    </div>
                    <div className="text-left">
                       <div className="text-[10px] font-black text-white uppercase tracking-widest leading-none mb-1">Verify Certification</div>
                       <div className="text-[9px] text-slate-500 font-medium uppercase tracking-tighter">Official VIT Bhopal Registry</div>
                    </div>
                 </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-12 md:gap-32 mx-auto lg:mx-0">
              <div>
                <h4 className="text-white font-black mb-8 uppercase tracking-[0.3em] text-[11px]">Engineering</h4>
                <ul className="space-y-6 text-sm md:text-base text-slate-500 font-black uppercase tracking-widest"><li className="hover:text-blue-500 transition-colors cursor-pointer">VITB Archives</li><li className="hover:text-blue-500 transition-colors cursor-pointer">Best Practices</li><li className="hover:text-blue-500 transition-colors cursor-pointer">Security</li></ul>
              </div>
              <div>
                <h4 className="text-white font-black mb-8 uppercase tracking-[0.3em] text-[11px]">Directives</h4>
                <ul className="space-y-6 text-sm md:text-base text-slate-500 font-black uppercase tracking-widest"><li className="hover:text-blue-500 transition-colors cursor-pointer">Recruitment</li><li className="hover:text-blue-500 transition-colors cursor-pointer">Partnerships</li><li className="hover:text-blue-500 transition-colors cursor-pointer" onClick={onVerifyCert}>Validation</li></ul>
              </div>
            </div>
          </div>
          <div className="pt-12 md:pt-16 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="text-[10px] md:text-xs font-black text-slate-700 uppercase tracking-[0.5em] text-center md:text-left">&copy; {new Date().getFullYear()} iCreate VIT Bhopal • Engineering Excellence</div>
            <div className="flex items-center gap-6 text-[10px] md:text-xs font-black text-slate-700 uppercase tracking-[0.3em]">
              <span>VIT Bhopal University Campus</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
              <span className="text-blue-500/50">SEO_V4.0</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WelcomeScreen;
export { ClubLogo };
