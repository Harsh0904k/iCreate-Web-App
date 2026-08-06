
import React, { useState } from 'react';
import { User } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

interface TeamAvailabilityGridProps {
  members: User[];
}

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const SLOTS = [
  { start: '08:30', end: '10:00', label: 'Slot 1' },
  { start: '10:05', end: '11:35', label: 'Slot 2' },
  { start: '11:40', end: '13:10', label: 'Slot 3' },
  { start: 'LUNCH', end: 'LUNCH', label: 'LUNCH', isSpacer: true },
  { start: '13:15', end: '14:45', label: 'Slot 4' },
  { start: '14:50', end: '16:20', label: 'Slot 5' },
  { start: '16:25', end: '17:55', label: 'Slot 6' },
  { start: '18:00', end: '19:30', label: 'Slot 7' }
];

const TeamAvailabilityGrid: React.FC<TeamAvailabilityGridProps> = ({ members }) => {
  const [selectedSlotDetail, setSelectedSlotDetail] = useState<{ day: string, slot: typeof SLOTS[0] } | null>(null);
  const [showPendingModal, setShowPendingModal] = useState(false);
  
  const totalTeamMembers = members.length;

  // Members who haven't filled the timetable yet
  const pendingMembers = members.filter(m => 
    !m.registration?.timetable || m.registration.timetable.length === 0
  );

  const getFreeMembers = (day: string, slotTime: string) => {
    return members.filter(m => 
      // CRITICAL: Only count members who have verified their timetable.
      // Those with missing data are excluded from 'Free' counts to ensure coordination precision.
      m.registration?.timetable && 
      m.registration.timetable.length > 0 &&
      !m.registration.timetable.find(d => d.day === day)?.slots.includes(slotTime)
    );
  };

  const getHeatColor = (freeCount: number) => {
    if (totalTeamMembers === 0) return 'bg-slate-900/20';
    // Heat is calculated relative to total force for better visual density
    const ratio = freeCount / totalTeamMembers;
    if (ratio >= 0.8) return 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400';
    if (ratio >= 0.5) return 'bg-blue-500/20 border-blue-500/40 text-blue-400';
    if (ratio >= 0.2) return 'bg-amber-500/20 border-amber-500/40 text-amber-400';
    return 'bg-red-500/10 border-red-500/20 text-red-500';
  };

  const handleSlotClick = (day: string, slot: typeof SLOTS[0]) => {
    if (slot.isSpacer) return;
    setSelectedSlotDetail({ day, slot });
  };

  return (
    <div className="w-full space-y-4">
      {/* Slot Detail Modal */}
      <AnimatePresence>
        {selectedSlotDetail && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-10">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSlotDetail(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-slate-800 bg-slate-900/50">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-1">Availability Roster</div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">
                      {selectedSlotDetail.day} • {selectedSlotDetail.slot.start} - {selectedSlotDetail.slot.end}
                    </h3>
                  </div>
                  <button 
                    onClick={() => setSelectedSlotDetail(null)}
                    className="p-2 text-slate-500 hover:text-white transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                   <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                     {getFreeMembers(selectedSlotDetail.day, selectedSlotDetail.slot.start).length} Members Available
                   </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-3 custom-scrollbar bg-slate-950/20">
                {getFreeMembers(selectedSlotDetail.day, selectedSlotDetail.slot.start).map((member, idx) => (
                  <div key={idx} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex items-center justify-between group hover:border-blue-500/30 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg">
                        {member.registration?.gender === 'Female' ? '👧' : '👦'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white uppercase leading-tight group-hover:text-blue-400 transition-colors">{member.registration?.name}</div>
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-tighter">{member.registration?.regNumber}</div>
                      </div>
                    </div>
                    <div className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${member.registration?.teamRole?.includes('Lead') ? 'text-red-500 border-red-500/20 bg-red-500/5' : 'text-slate-400 border-slate-700'}`}>
                      {member.registration?.teamRole || 'Member'}
                    </div>
                  </div>
                ))}
                {getFreeMembers(selectedSlotDetail.day, selectedSlotDetail.slot.start).length === 0 && (
                  <div className="py-20 text-center text-slate-600 italic text-xs uppercase tracking-widest">No members are free during this slot.</div>
                )}
              </div>

              <div className="p-6 border-t border-slate-800 bg-slate-900/50 text-center">
                <button 
                  onClick={() => setSelectedSlotDetail(null)}
                  className="w-full bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-lg"
                >
                  Dismiss Terminal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pending Timetable Modal */}
      <AnimatePresence>
        {showPendingModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-10">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowPendingModal(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-slate-800 bg-slate-900/50 text-center">
                <div className="flex justify-between items-start mb-4">
                  <div className="text-left">
                    <div className="text-[10px] font-black text-orange-500 uppercase tracking-[0.2em] mb-1">Incomplete Synchronization</div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">
                      Pending Timetables
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowPendingModal(false)}
                    className="p-2 text-slate-500 hover:text-white transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
                <p className="text-slate-500 text-xs italic text-left">The following council members have not yet uploaded their class schedules. Their availability data is currently missing from the heatmaps.</p>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-3 custom-scrollbar bg-slate-950/20">
                {pendingMembers.map((member, idx) => (
                  <div key={idx} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex items-center justify-between group hover:border-orange-500/30 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg">
                        {member.registration?.gender === 'Female' ? '👧' : '👦'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white uppercase leading-tight group-hover:text-orange-400 transition-colors">{member.registration?.name}</div>
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-tighter">{member.registration?.regNumber}</div>
                      </div>
                    </div>
                    <div className="text-right">
                       <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{member.registration?.teamName}</div>
                       <div className="text-[7px] font-bold text-orange-500 uppercase px-2 py-0.5 bg-orange-500/5 border border-orange-500/20 rounded">Pending</div>
                    </div>
                  </div>
                ))}
                {pendingMembers.length === 0 && (
                  <div className="py-20 text-center text-slate-600 italic text-xs uppercase tracking-widest">Great work! All team members have synced their schedules.</div>
                )}
              </div>

              <div className="p-6 border-t border-slate-800 bg-slate-900/50 text-center">
                <button 
                  onClick={() => setShowPendingModal(false)}
                  className="w-full bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-lg"
                >
                  Dismiss Terminal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top Statistic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center text-purple-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
            <div>
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Total Team Force</div>
              <div className="text-xl font-black text-white uppercase tracking-tighter">Registered Agents: <span className="text-purple-500">{totalTeamMembers}</span></div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Global Integration</div>
            <div className="text-[8px] font-mono text-slate-500 mt-0.5 uppercase tracking-tighter">SYNC_ACTIVE_LIVE</div>
          </div>
        </div>

        <button 
          onClick={() => setShowPendingModal(true)}
          className={`bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-lg transition-all hover:border-orange-500/50 group ${pendingMembers.length > 0 ? 'ring-1 ring-orange-500/10' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${pendingMembers.length > 0 ? 'bg-orange-600/20 text-orange-500' : 'bg-green-600/20 text-green-500'}`}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <div className="text-left">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Pending Schedule Sync</div>
              <div className={`text-xl font-black uppercase tracking-tighter transition-colors ${pendingMembers.length > 0 ? 'text-orange-400 group-hover:text-orange-300' : 'text-green-400'}`}>
                {pendingMembers.length} Missing <span className="text-xs font-bold text-slate-600 italic">(Tap to view)</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Action Required</div>
            <div className={`text-[8px] font-mono mt-0.5 uppercase tracking-tighter ${pendingMembers.length > 0 ? 'text-orange-500/60' : 'text-green-500/60'}`}>
              {pendingMembers.length > 0 ? 'DATA_GAP_DETECTED' : 'ALL_SYSTEMS_NOMINAL'}
            </div>
          </div>
        </button>
      </div>

      <div className="w-full rounded-[1.5rem] md:rounded-[2.5rem] border border-slate-800 bg-slate-950/50 shadow-2xl p-1 overflow-hidden animate-in fade-in zoom-in duration-500">
        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="bg-slate-900/80">
              <th rowSpan={2} className="border border-slate-800 p-2 text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest text-center w-[10%]">COORDINATION GRID</th>
              <th className="border border-slate-800 p-1 md:p-2 text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-tighter text-center bg-slate-900/50 w-[8%]">Start</th>
              {SLOTS.map((slot, i) => (
                <th key={`start-${i}`} className={`border border-slate-800 p-1 md:p-3 text-[9px] md:text-[11px] font-mono font-bold text-slate-300 text-center ${slot.isSpacer ? 'bg-slate-800/30' : ''}`}>
                  {slot.start}
                </th>
              ))}
            </tr>
            <tr className="bg-slate-900/80">
              <th className="border border-slate-800 p-1 md:p-2 text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-tighter text-center bg-slate-900/50">End</th>
              {SLOTS.map((slot, i) => (
                <th key={`end-${i}`} className={`border border-slate-800 p-1 md:p-3 text-[9px] md:text-[11px] font-mono font-bold text-slate-300 text-center ${slot.isSpacer ? 'bg-slate-800/30' : ''}`}>
                  {slot.end}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day} className="group transition-colors border-b border-slate-800">
                <td className="border border-slate-800 p-2 md:p-5 text-[10px] md:text-[12px] font-black text-slate-200 text-center bg-slate-900/30 group-hover:bg-slate-900/50">{day}</td>
                <td className="border border-slate-800 p-2 md:p-4 text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest text-center bg-slate-900/10">FREE</td>
                {SLOTS.map((slot, i) => {
                  if (slot.isSpacer) {
                    return (
                      <td key={`${day}-spacer`} className="border border-slate-800 bg-slate-900/40 p-1 md:p-2 text-[7px] md:text-[9px] font-black text-slate-600 uppercase text-center vertical-text">
                        LUNCH
                      </td>
                    );
                  }
                  const freeCount = getFreeMembers(day, slot.start).length;
                  return (
                    <td 
                      key={`${day}-${slot.start}`}
                      onClick={() => handleSlotClick(day, slot)}
                      className={`border border-slate-800 p-0.5 md:p-1.5 transition-all relative group/cell cursor-pointer ${getHeatColor(freeCount)}`}
                    >
                      <div className="h-10 md:h-16 w-full rounded-md md:rounded-xl flex flex-col items-center justify-center transition-all group-hover/cell:scale-95">
                        <span className="text-[12px] md:text-2xl font-black tracking-tighter leading-none">
                          {freeCount}
                        </span>
                        <span className="text-[6px] md:text-[8px] font-bold uppercase tracking-widest mt-1 opacity-70">Free</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        
        <div className="mt-4 md:mt-8 p-4 md:p-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6 bg-slate-900/20">
          <div className="flex items-center gap-2 md:gap-4">
              <div className="w-5 h-5 md:w-6 md:h-6 rounded-lg bg-blue-600/20 flex items-center justify-center">
                <svg className="w-3 h-3 md:w-4 md:h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-[8px] md:text-[11px] text-slate-500 font-bold uppercase tracking-[0.1em] leading-relaxed max-w-md">Interactive heatmap. Only includes members with submitted timetables. Click any slot to view the confirmed available council members.</p>
          </div>
          <div className="flex items-center gap-4 md:gap-6 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-500/20 border border-emerald-500/40 rounded"></div>
                <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500/10 border border-red-500/20 rounded"></div>
                <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase">Conflict</span>
              </div>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .vertical-text {
          writing-mode: vertical-rl;
          text-orientation: mixed;
          transform: rotate(180deg);
        }
      `}} />
    </div>
  );
};

export default TeamAvailabilityGrid;
