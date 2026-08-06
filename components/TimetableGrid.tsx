
import React from 'react';
import { DaySchedule } from '../types';

interface TimetableGridProps {
  value: DaySchedule[];
  onChange: (value: DaySchedule[]) => void;
  readOnly?: boolean;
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

const TimetableGrid: React.FC<TimetableGridProps> = ({ value = [], onChange, readOnly = false }) => {
  const toggleSlot = (day: string, slotTime: string) => {
    if (readOnly || slotTime === 'LUNCH') return;

    const newSchedule = [...value];
    const daySchedule = newSchedule.find(s => s.day === day);

    if (daySchedule) {
      if (daySchedule.slots.includes(slotTime)) {
        daySchedule.slots = daySchedule.slots.filter(s => s !== slotTime);
      } else {
        daySchedule.slots.push(slotTime);
      }
    } else {
      newSchedule.push({ day, slots: [slotTime] });
    }
    onChange(newSchedule);
  };

  const isSelected = (day: string, slotTime: string) => {
    return value.find(s => s.day === day)?.slots.includes(slotTime) || false;
  };

  return (
    <div className="w-full rounded-[1.5rem] md:rounded-[2.5rem] border border-slate-800 bg-slate-950/50 shadow-2xl p-1 overflow-hidden">
      <table className="w-full border-collapse table-fixed">
        <thead>
          {/* Header Row 1: Start Times */}
          <tr className="bg-slate-900/80">
            <th rowSpan={2} className="border border-slate-800 p-2 text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest text-center w-[10%]">THEORY</th>
            <th className="border border-slate-800 p-1 md:p-2 text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-tighter text-center bg-slate-900/50 w-[8%]">Start</th>
            {SLOTS.map((slot, i) => (
              <th key={`start-${i}`} className={`border border-slate-800 p-1 md:p-3 text-[9px] md:text-[11px] font-mono font-bold text-slate-300 text-center ${slot.isSpacer ? 'bg-slate-800/30' : ''}`}>
                {slot.start}
              </th>
            ))}
          </tr>
          {/* Header Row 2: End Times */}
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
              <td className="border border-slate-800 p-2 md:p-4 text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest text-center bg-slate-900/10">THEORY</td>
              {SLOTS.map((slot, i) => {
                if (slot.isSpacer) {
                  return (
                    <td key={`${day}-spacer`} className="border border-slate-800 bg-slate-900/40 p-1 md:p-2 text-[7px] md:text-[9px] font-black text-slate-600 uppercase text-center vertical-text">
                      LUNCH
                    </td>
                  );
                }
                const active = isSelected(day, slot.start);
                return (
                  <td 
                    key={`${day}-${slot.start}`}
                    onClick={() => toggleSlot(day, slot.start)}
                    className={`border border-slate-800 p-0.5 md:p-1.5 transition-all relative group/cell ${!readOnly ? 'cursor-pointer' : ''} ${active ? 'bg-red-500/10' : 'hover:bg-blue-500/5'}`}
                  >
                    <div className={`h-10 md:h-16 w-full rounded-md md:rounded-xl flex flex-col items-center justify-center transition-all ${active ? 'bg-red-600 shadow-[0_0_15px_rgba(220,38,38,0.4)] border border-red-400/30' : 'bg-slate-900/20'}`}>
                       {active ? (
                         <>
                           <span className="text-[7px] md:text-[9px] font-black text-white uppercase tracking-tighter mb-0.5">BUSY</span>
                           <span className="hidden md:inline text-[7px] font-mono text-red-100/60 uppercase">{slot.start} - {slot.end}</span>
                         </>
                       ) : (
                         !readOnly && <span className="text-[6px] md:text-[7px] font-bold text-slate-700 uppercase opacity-0 group-hover/cell:opacity-100 transition-opacity">CLASS</span>
                       )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <div className="mt-4 md:mt-8 p-4 md:p-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">
           <div className="flex items-center gap-2 md:gap-4">
              <div className="w-5 h-5 md:w-6 md:h-6 rounded-lg bg-blue-600/20 flex items-center justify-center">
                 <svg className="w-3 h-3 md:w-4 md:h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-[8px] md:text-[11px] text-slate-500 font-bold uppercase tracking-[0.1em] leading-relaxed max-w-md">Synchronize your academic slots to update availability.</p>
           </div>
           <div className="flex items-center gap-4 md:gap-8 shrink-0">
              <div className="flex items-center gap-2 md:gap-3">
                 <div className="w-3 h-3 md:w-5 md:h-5 bg-red-600 rounded-md md:rounded-lg shadow-[0_0_12px_rgba(220,38,38,0.4)]"></div>
                 <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Class</span>
              </div>
              <div className="flex items-center gap-2 md:gap-3">
                 <div className="w-3 h-3 md:w-5 md:h-5 bg-slate-800 rounded-md md:rounded-lg border border-slate-700"></div>
                 <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Free</span>
              </div>
           </div>
        </div>
      )}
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

export default TimetableGrid;
