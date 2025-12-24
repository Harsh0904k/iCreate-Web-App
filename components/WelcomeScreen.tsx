import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, TeamRole, ClubStats } from '../types';

interface WelcomeScreenProps {
  onContinue: () => void;
  allUsers: User[];
  clubStats: ClubStats;
  initialView?: 'landing' | 'team' | 'about';
  currentUser?: User | null;
  onBackToDashboard?: () => void;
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
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 100 }}
      className={`${dimensions} ${className} relative group`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_25px_rgba(59,130,246,0.6)]">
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
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay: index * 0.1, duration: 0.6 }}
    whileHover={{ y: -5, scale: 1.02 }}
    className="bg-slate-900/40 backdrop-blur-sm border border-slate-800 p-4 md:p-6 rounded-2xl md:rounded-3xl group hover:border-blue-500/50 transition-all cursor-default"
  >
    <div className="text-2xl md:text-3xl mb-1 md:mb-2">{icon}</div>
    <div className="text-xl md:text-3xl font-black text-white group-hover:text-blue-400 transition-colors">{value}</div>
    <div className="text-[8px] md:text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</div>
  </motion.div>
);

const SocialActionCard = ({ name, icon, gradient, glow, link, cta }: { name: string, icon: React.ReactNode, gradient: string, glow: string, link: string, cta: string }) => (
  <motion.a 
    href={link} 
    target="_blank" 
    rel="noopener noreferrer"
    whileHover={{ y: -5, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    className={`relative group overflow-hidden bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl md:rounded-[2.5rem] flex flex-col items-center text-center transition-all ${glow}`}
  >
    <div className={`absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-500 ${gradient}`}></div>
    <div className="mb-2 md:mb-4 p-3 md:p-4 rounded-xl md:rounded-3xl bg-slate-950 border border-slate-800 group-hover:border-transparent transition-colors">
      {icon}
    </div>
    <h4 className="text-white font-black uppercase text-[10px] md:text-xs tracking-[0.1em] md:tracking-[0.2em] mb-1">{name}</h4>
    <p className="text-slate-500 text-[8px] md:text-[10px] font-medium uppercase mb-3 md:mb-4">{cta}</p>
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      whileHover={{ opacity: 1, y: 0 }}
      className={`w-full py-2 rounded-lg md:rounded-2xl text-[8px] md:text-[10px] font-black uppercase tracking-widest text-white transition-all ${gradient}`}
    >
      Connect
    </motion.div>
  </motion.a>
);

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onContinue, allUsers, clubStats, initialView = 'landing', currentUser, onBackToDashboard }) => {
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

  const scrollToSection = (id: string) => {
    setIsMobileMenuOpen(false);
    if (view !== 'landing') {
      setView('landing');
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) element.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const element = document.getElementById(id);
      if (element) element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const setAppView = (v: 'landing' | 'team' | 'about') => {
    setView(v);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30 overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.08]"></div>
        <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.15, 0.1] }} transition={{ duration: 10, repeat: Infinity }} className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-blue-600/10 blur-[150px] rounded-full" />
        <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.12, 0.1] }} transition={{ duration: 8, repeat: Infinity, delay: 2 }} className="absolute bottom-0 right-0 w-[40%] h-[40%] bg-purple-600/10 blur-[150px] rounded-full" />
      </div>

      <motion.nav 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 ${scrolled || view !== 'landing' ? 'bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 py-3 md:py-4' : 'bg-transparent py-5 md:py-8'}`}
      >
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 md:gap-4 cursor-pointer" onClick={() => setAppView('landing')}>
            <ClubLogo size="sm" />
            <div className="flex flex-col">
              <span className="font-black tracking-tighter text-base md:text-lg leading-none">iCreate <span className="text-blue-500">Club</span></span>
              <span className="text-[7px] md:text-[9px] font-bold text-slate-500 uppercase tracking-widest">Engineering Collective</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex gap-8 items-center">
              <button onClick={() => scrollToSection('motive')} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white transition-colors relative group">
                Motive <span className="absolute -bottom-1 left-0 w-0 h-px bg-blue-500 group-hover:w-full transition-all duration-300"></span>
              </button>
              <button onClick={() => setAppView('about')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-colors relative group ${view === 'about' ? 'text-blue-500' : 'text-slate-400 hover:text-white'}`}>
                About <span className={`absolute -bottom-1 left-0 h-px bg-blue-500 transition-all duration-300 ${view === 'about' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
              </button>
              <button onClick={() => setAppView('team')} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-colors relative group ${view === 'team' ? 'text-blue-500' : 'text-slate-400 hover:text-white'}`}>
                Council <span className={`absolute -bottom-1 left-0 h-px bg-blue-500 transition-all duration-300 ${view === 'team' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
              </button>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : onContinue} className="px-6 py-2 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg shadow-blue-500/20">
                {currentUser ? 'Dashboard' : 'Login'}
              </motion.button>
            </div>

            <div className="flex md:hidden items-center gap-2">
              <motion.button onClick={currentUser ? onBackToDashboard : onContinue} className="px-4 py-1.5 bg-blue-600 text-white text-[9px] font-black uppercase tracking-widest rounded-full">
                {currentUser ? 'Dash' : 'Login'}
              </motion.button>
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-slate-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMobileMenuOpen ? "M6 18L18 6" : "M4 6h16M4 12h16M4 18h16"}/></svg>
              </button>
            </div>
          </div>
        </div>
      </motion.nav>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: '100%' }}
            className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-2xl md:hidden flex flex-col p-8 pt-24"
          >
            <div className="space-y-8">
              <button onClick={() => scrollToSection('motive')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors">Our Motive</button>
              <button onClick={() => setAppView('about')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors">About Club</button>
              <button onClick={() => setAppView('team')} className="block text-4xl font-black text-white uppercase tracking-tighter hover:text-blue-500 transition-colors">The Council</button>
              <button onClick={currentUser ? onBackToDashboard : onContinue} className="block text-4xl font-black text-blue-500 uppercase tracking-tighter">
                {currentUser ? 'Go To Dash' : 'Portal Access'}
              </button>
            </div>
            <div className="mt-auto pt-10 border-t border-slate-900 flex justify-between items-center">
              <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">iCreate Society</div>
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
      {view === 'landing' ? (
        <motion.div key="landing" initial="hidden" animate="show" exit="hidden" variants={containerVariants} className="duration-700">
          <section className="relative pt-32 pb-20 md:pt-64 md:pb-40 px-4 md:px-6 flex flex-col items-center">
            <motion.div variants={itemVariants} className="mb-8 md:mb-12"><ClubLogo size="lg" /></motion.div>

            <motion.div variants={containerVariants} className="container mx-auto text-center relative z-10">
              <motion.div variants={itemVariants} className="inline-flex items-center gap-3 px-4 py-2 mb-8 rounded-full bg-blue-500/10 border border-blue-500/20 text-[9px] md:text-[10px] font-black tracking-[0.3em] text-blue-400 uppercase">Premier Engineering Collective</motion.div>
              
              <motion.h1 variants={itemVariants} className="text-5xl md:text-8xl lg:text-[10rem] font-black text-white mb-8 md:mb-10 tracking-tighter leading-[0.85]">
                INNOVATE.<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500">CONQUER.</span>
              </motion.h1>

              <motion.p variants={itemVariants} className="text-base md:text-2xl text-slate-400 font-medium max-w-2xl mx-auto mb-12 md:mb-16 leading-relaxed">Turning bold ideas into real-world technology. We are the architects of the next generation.</motion.p>

              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : onContinue} className="px-8 md:px-12 py-5 md:py-6 bg-white text-slate-950 font-black rounded-2xl md:rounded-3xl text-xs md:text-sm uppercase tracking-[0.2em] shadow-2xl flex items-center justify-center gap-4 group">
                  {currentUser ? 'Return to Dash' : 'Enter InnoQuest'} <svg className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => scrollToSection('motive')} className="px-8 md:px-12 py-5 md:py-6 bg-slate-900/50 backdrop-blur-md border border-slate-800 text-white font-black rounded-2xl md:rounded-3xl text-xs md:text-sm uppercase tracking-[0.2em]">Our Mission</motion.button>
              </motion.div>
            </motion.div>

            <div className="container mx-auto mt-24 md:mt-32 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-8 px-2 md:px-4">
              <StatCard index={0} icon="⚡" label="Creators" value={clubStats.activeCreators} />
              <StatCard index={1} icon="🏗️" label="Events" value={clubStats.eventsHosted} />
              <StatCard index={2} icon="🏆" label="Projects" value={clubStats.projectsMade} />
              <StatCard index={3} icon="🌐" label="Registry" value={clubStats.registeredStudents} />
            </div>
          </section>

          <section id="motive" className="py-24 md:py-40 px-4 md:px-6 bg-slate-900/20 relative">
            <div className="container mx-auto text-center">
              <div className="max-w-4xl mx-auto">
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em] mb-10">The iCreate Ethos</motion.div>
                <motion.h2 initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="text-4xl md:text-8xl font-black text-white mb-10 md:mb-12 tracking-tighter leading-tight">OUR MOTIVE IS <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-500">ABSOLUTE.</span></motion.h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 text-left items-center">
                   <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="space-y-6 md:space-y-8">
                      <p className="text-xl md:text-3xl font-medium text-slate-300 italic">"At iCreate, we bridge the chasm between <span className="text-white font-bold border-b-2 border-blue-600/50">abstract thought</span> and <span className="text-white font-bold border-b-2 border-purple-600/50">tangible execution.</span>"</p>
                      <p className="text-slate-400 text-base md:text-lg leading-relaxed">We foster a relentless culture of makers. Our motive is to provide every student with deep mentorship and high-octane community to transform bold engineering dreams into functional reality.</p>
                   </motion.div>
                   <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="bg-slate-900/50 border border-slate-800 p-8 md:p-12 rounded-[2rem] md:rounded-[4rem] relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-2 h-full bg-blue-600" />
                      <div className="space-y-6">
                         {[{ label: "IDEATE", desc: "Forging radical concepts from first principles." }, { label: "EXECUTE", desc: "Hardening prototypes through rigorous iteration." }, { label: "EMPOWER", desc: "Democratizing high-fidelity engineering." }].map((item, idx) => (
                           <div key={idx} className="flex gap-4 items-start">
                              <span className="font-mono text-blue-500 font-bold opacity-50 text-sm">0{idx+1}</span>
                              <div><h4 className="text-white font-black text-xs uppercase tracking-widest mb-1">{item.label}</h4><p className="text-slate-500 text-xs md:text-sm">{item.desc}</p></div>
                           </div>
                         ))}
                      </div>
                   </motion.div>
                </div>
              </div>
            </div>
          </section>
        </motion.div>
      ) : view === 'team' ? (
        <motion.div key="team" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="pt-32 md:pt-48 pb-20 md:pb-32 px-4 min-h-[80vh]">
          <div className="container mx-auto">
             <div className="text-center mb-16 md:mb-24">
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.3em]">Technical Board & Council</motion.div>
                <h2 className="text-4xl md:text-8xl font-black text-white mb-6 tracking-tighter uppercase leading-none">Council <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-400">Roster</span></h2>
                <p className="text-slate-500 text-base md:text-xl max-w-2xl mx-auto">The architects of our ecosystem. Grouped by department and authority.</p>
             </div>
             <div className="space-y-16 md:space-y-24">
               {groupedCouncil.map((team, tIdx) => (
                 <div key={tIdx} className="space-y-8 md:space-y-10">
                   <div className="flex items-center gap-4">
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-800"></div>
                      <h3 className="text-lg md:text-2xl font-black text-white uppercase tracking-[0.3em] px-6 py-2 bg-slate-900/50 border border-slate-800 rounded-xl md:rounded-2xl shadow-xl whitespace-nowrap">{team.teamName}</h3>
                      <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-800"></div>
                   </div>
                   <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                     {team.members.map((member, i) => (
                       <motion.div key={i} variants={itemVariants} className="group relative">
                         <div className="absolute inset-0 bg-blue-600/10 blur-2xl rounded-[3rem] opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                         <div className="relative bg-slate-900 border border-slate-800 p-8 md:p-10 rounded-[2.5rem] h-full flex flex-col transition-all group-hover:-translate-y-2 group-hover:border-blue-500/50 shadow-2xl overflow-hidden">
                           <div className="flex justify-between items-start mb-6">
                             <motion.div whileHover={{ rotate: [0, -10, 10, 0] }} className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-slate-800 border border-slate-700 flex items-center justify-center text-4xl group-hover:bg-blue-600 transition-all duration-500">{member.registration?.gender === 'Female' ? '👩‍🚀' : '👨‍🚀'}</motion.div>
                             <div className="bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border border-blue-500/10">Verified</div>
                           </div>
                           <h3 className="text-xl md:text-2xl font-black text-white mb-1 tracking-tight uppercase">{member.registration?.name}</h3>
                           <div className="flex flex-col gap-1 mb-6">
                              <div className="text-blue-500 text-[9px] md:text-[10px] font-black uppercase tracking-widest">{member.registration?.teamName} Council</div>
                              <div className={`text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] ${member.registration?.teamRole?.includes('President') ? 'text-red-500' : 'text-slate-400'}`}>{member.registration?.teamRole || 'Member'}</div>
                           </div>
                           <div className="bg-slate-950/50 p-4 md:p-6 rounded-2xl border border-slate-800 space-y-3 font-mono text-[9px] md:text-[10px] text-slate-400 flex-1">
                              <div className="flex justify-between border-b border-slate-800/50 pb-2"><span className="uppercase text-slate-600 font-bold">ID:</span><span className="text-slate-200">{member.registration?.regNumber}</span></div>
                              <div className="flex flex-col gap-1"><span className="uppercase text-slate-600 font-bold">Identity:</span><span className="text-blue-400 truncate">{member.username}</span></div>
                           </div>
                         </div>
                       </motion.div>
                     ))}
                   </motion.div>
                 </div>
               ))}
             </div>
             <div className="mt-20 md:mt-32 text-center">
               <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : () => setAppView('landing')} className="px-10 md:px-12 py-4 md:py-5 bg-slate-900 border border-slate-800 text-slate-400 font-black uppercase tracking-widest text-[9px] md:text-[10px] hover:text-white transition-all rounded-2xl flex items-center gap-4 mx-auto group">
                 <svg className="w-4 h-4 md:w-5 md:h-5 rotate-180 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                 {currentUser ? 'Return to Dash' : 'Back to Grid'}
               </motion.button>
             </div>
          </div>
        </motion.div>
      ) : (
        <motion.div key="about" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="pt-32 md:pt-48 pb-20 md:pb-32 px-4 min-h-[80vh]">
          <div className="container mx-auto">
            <div className="max-w-5xl mx-auto space-y-12 md:space-y-16 text-center">
              <div>
                <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.3em]">Technical Club Identity</motion.div>
                <h2 className="text-4xl md:text-8xl font-black text-white mb-6 tracking-tighter uppercase leading-none">About <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500">iCreate</span></h2>
                <p className="text-slate-400 text-base md:text-xl font-medium mt-4">The Nexus of hardware-software integration.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-start text-left">
                <div className="space-y-8 md:space-y-10">
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }} className="space-y-6">
                    <p className="text-xl md:text-2xl font-medium text-slate-300 leading-relaxed">iCreate is a <span className="text-white font-bold underline decoration-blue-500 text-lg md:text-2xl">Premier Tech Society</span>.</p>
                    <p className="text-slate-400 text-sm md:text-lg leading-relaxed">We specialize in hardware, software, and the fusion of both. From robotics and IoT to full-stack engineering, we build systems that solve real-world problems. Our mission is to foster innovation through hands-on creation.</p>
                  </motion.div>
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2"><div className="h-px flex-1 bg-slate-800"></div><span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em]">Community</span><div className="h-px flex-1 bg-slate-800"></div></div>
                    <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-3 gap-4 md:gap-6">
                       <SocialActionCard name="Instagram" link="https://www.instagram.com/icreate_vitb/" cta="2k+ Members" gradient="bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500" glow="hover:shadow-[0_0_40px_rgba(236,72,153,0.3)]" icon={<svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>} />
                       <SocialActionCard name="LinkedIn" link="https://www.linkedin.com/company/icreate-vitb" cta="Network Hub" gradient="bg-gradient-to-br from-blue-700 to-indigo-800" glow="hover:shadow-[0_0_40px_rgba(37,99,235,0.3)]" icon={<svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.761 0 5-2.239 5-5v-14c0-2.761-2.239-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>} />
                       <SocialActionCard name="WhatsApp" link="https://chat.whatsapp.com/HUGLDVq0bY2D0YqXXCXWRo" cta="Active Lab" gradient="bg-gradient-to-br from-green-500 to-emerald-700" glow="hover:shadow-[0_0_40px_rgba(16,185,129,0.3)]" icon={<svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-12.05z"/></svg>} />
                    </motion.div>
                  </div>
                </div>
                <div className="space-y-6 md:space-y-8">
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] shadow-2xl relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 opacity-5 group-hover:opacity-10 transition-opacity"><ClubLogo size="lg" /></div>
                    <h3 className="text-base md:text-lg font-black text-white uppercase tracking-widest mb-6 flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-purple-500"></div>Advisor Pool</h3>
                    <div className="p-5 bg-slate-950/50 rounded-2xl border border-slate-800">
                      <div className="text-[9px] font-black text-slate-600 uppercase mb-1">Coordinator Identity</div>
                      <div className="text-lg font-black text-white">{clubStats.facultyName || 'Awaiting Setup'}</div>
                      <div className="text-[10px] font-mono text-purple-400 mt-2 lowercase truncate">{clubStats.facultyEmail || 'No channel established'}</div>
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] shadow-2xl relative overflow-hidden group">
                    <h3 className="text-base md:text-lg font-black text-white uppercase tracking-widest mb-6 flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-blue-500"></div>Origin Protocol</h3>
                    <div className="space-y-4">
                      <div className="p-5 bg-slate-950/50 rounded-2xl border border-slate-800">
                        <div className="text-[9px] font-black text-slate-600 uppercase mb-1">Club Founder</div>
                        <div className="text-base font-black text-white">Harsh Kumar</div>
                        <div className="text-[10px] font-mono text-blue-400 mt-1 uppercase">23BAI10509</div>
                      </div>
                      <div className="p-5 bg-slate-950/50 rounded-2xl border border-slate-800">
                        <div className="text-[9px] font-black text-slate-600 uppercase mb-1">Webapp Created By</div>
                        <div className="text-base font-black text-white">Harsh Kumar</div>
                        <div className="text-[10px] font-mono text-blue-400 mt-1 uppercase">23BAI10509</div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
              <div className="mt-12 md:mt-16 text-center">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={currentUser ? onBackToDashboard : () => setAppView('landing')} className="px-10 md:px-12 py-4 md:py-5 bg-slate-900 border border-slate-800 text-slate-400 font-black uppercase tracking-widest text-[9px] md:text-[10px] hover:text-white transition-all rounded-2xl flex items-center gap-4 mx-auto group">
                  <svg className="w-4 h-4 md:w-5 md:h-5 rotate-180 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  {currentUser ? 'Return to Dash' : 'Back to Grid'}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      <footer className="pt-24 md:pt-32 pb-12 md:pb-16 px-4 md:px-6 border-t border-slate-900 bg-slate-950 relative overflow-hidden">
        <div className="container mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-start mb-16 md:mb-24 gap-12">
            <div className="max-w-md text-center lg:text-left mx-auto lg:mx-0">
              <div className="flex items-center justify-center lg:justify-start gap-4 mb-8">
                <ClubLogo size="sm" />
                <span className="font-black tracking-tighter text-xl md:text-2xl uppercase">iCreate <span className="text-blue-500 font-mono italic">Club</span></span>
              </div>
              <p className="text-slate-500 text-base md:text-lg leading-relaxed">The premier hub for engineering excellence. Building the future, one circuit at a time.</p>
            </div>
            <div className="grid grid-cols-2 gap-8 md:gap-20 mx-auto lg:mx-0">
              <div>
                <h4 className="text-white font-black mb-6 uppercase tracking-[0.2em] text-[10px]">Resource Hub</h4>
                <ul className="space-y-4 text-xs md:text-sm text-slate-500 font-medium"><li className="hover:text-blue-400 transition-colors">Project Archive</li><li className="hover:text-blue-400 transition-colors">Standards</li></ul>
              </div>
              <div>
                <h4 className="text-white font-black mb-6 uppercase tracking-[0.2em] text-[10px]">Network</h4>
                <ul className="space-y-4 text-xs md:text-sm text-slate-500 font-medium"><li className="hover:text-blue-400 transition-colors">Join Ranks</li><li className="hover:text-blue-400 transition-colors">Partner Labs</li></ul>
              </div>
            </div>
          </div>
          <div className="pt-10 md:pt-12 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-[8px] md:text-[10px] font-bold text-slate-700 uppercase tracking-[0.4em] text-center md:text-left">&copy; {new Date().getFullYear()} iCreate • All Systems Operational</div>
            <div className="flex items-center gap-4 text-[8px] md:text-[10px] font-bold text-slate-700 uppercase tracking-[0.2em]"><span>Built by iCreate</span><span className="w-1 h-1 rounded-full bg-slate-800"></span><span>v3.2.0</span></div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WelcomeScreen;
export { ClubLogo };