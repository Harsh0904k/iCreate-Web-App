import React, { useState, useEffect, useRef, useMemo } from 'react';

interface Point {
  x: number;
  y: number;
}

interface Terminal {
  id: string;
  componentId: string;
  type: 'pos' | 'neg';
  x: number;
  y: number;
  label: string;
}

interface Wire {
  id: string;
  from: string; // Terminal ID
  to: string;   // Terminal ID
  points: Point[]; // Path of the wire
}

interface Component {
  id: string;
  name: string;
  type: 'power' | 'led' | 'switch';
  terminals: Terminal[];
}

interface CircuitPuzzleProps {
  onComplete: () => void;
  level: number;
}

const CircuitPuzzle: React.FC<CircuitPuzzleProps> = ({ onComplete, level }) => {
  const [wires, setWires] = useState<Wire[]>([]);
  const [activeTerminal, setActiveTerminal] = useState<string | null>(null);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [switchClosed, setSwitchClosed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'short' | 'incomplete' | 'mode_error'>('idle');
  const [activeLedIds, setActiveLedIds] = useState<string[]>([]);
  const [mousePos, setMousePos] = useState<Point>({ x: 0, y: 0 });
  const [editWarning, setEditWarning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const compX = {
    bat: 50,
    swIn: 160,
    swOut: 240,
    ledA: 360,
    ledK: 440
  };

  const components: Component[] = useMemo(() => {
    const power = {
      id: 'bat',
      name: level === 0 ? '1.5V AA Battery' : '9V Battery',
      type: 'power',
      terminals: [
        { id: 'bat-pos', componentId: 'bat', type: 'pos', x: compX.bat, y: 150, label: 'VCC' },
        { id: 'bat-neg', componentId: 'bat', type: 'neg', x: compX.bat, y: 250, label: 'GND' }
      ]
    } as Component;

    const mainSwitch = {
      id: 'sw',
      name: 'Master Switch',
      type: 'switch',
      terminals: [
        { id: 'sw-in', componentId: 'sw', type: 'pos', x: compX.swIn, y: 85, label: 'LINE' },
        { id: 'sw-out', componentId: 'sw', type: 'neg', x: compX.swOut, y: 85, label: 'LOAD' }
      ]
    } as Component;

    if (level === 0) {
      return [
        power,
        mainSwitch,
        {
          id: 'led1',
          name: 'LED Red',
          type: 'led',
          terminals: [
            { id: 'led1-a', componentId: 'led1', type: 'pos', x: compX.ledA, y: 85, label: 'A1' },
            { id: 'led1-k', componentId: 'led1', type: 'neg', x: compX.ledK, y: 85, label: 'K1' }
          ]
        }
      ];
    } else if (level === 1) {
      return [
        power,
        mainSwitch,
        {
          id: 'led1',
          name: 'LED Red',
          type: 'led',
          terminals: [
            { id: 'led1-a', componentId: 'led1', type: 'pos', x: compX.ledA, y: 85, label: 'A1' },
            { id: 'led1-k', componentId: 'led1', type: 'neg', x: compX.ledK, y: 85, label: 'K1' }
          ]
        },
        {
          id: 'led2',
          name: 'LED Green',
          type: 'led',
          terminals: [
            { id: 'led2-a', componentId: 'led2', type: 'pos', x: compX.ledA, y: 215, label: 'A2' },
            { id: 'led2-k', componentId: 'led2', type: 'neg', x: compX.ledK, y: 215, label: 'K2' }
          ]
        }
      ];
    } else {
      return [
        power,
        mainSwitch,
        {
          id: 'led1',
          name: 'LED Red',
          type: 'led',
          terminals: [
            { id: 'led1-a', componentId: 'led1', type: 'pos', x: compX.ledA, y: 85, label: 'A1' },
            { id: 'led1-k', componentId: 'led1', type: 'neg', x: compX.ledK, y: 85, label: 'K1' }
          ]
        },
        {
          id: 'led2',
          name: 'LED Green',
          type: 'led',
          terminals: [
            { id: 'led2-a', componentId: 'led2', type: 'pos', x: compX.ledA, y: 215, label: 'A2' },
            { id: 'led2-k', componentId: 'led2', type: 'neg', x: compX.ledK, y: 215, label: 'K2' }
          ]
        },
        {
          id: 'led3',
          name: 'LED Blue',
          type: 'led',
          terminals: [
            { id: 'led3-a', componentId: 'led3', type: 'pos', x: compX.ledA, y: 345, label: 'A3' },
            { id: 'led3-k', componentId: 'led3', type: 'neg', x: compX.ledK, y: 345, label: 'K3' }
          ]
        }
      ];
    }
  }, [level, compX]);

  const allTerminals = useMemo(() => components.flatMap(c => c.terminals), [components]);

  const checkConnection = (t1: string, t2: string) => {
    return wires.some(w => (w.from === t1 && w.to === t2) || (w.from === t2 && w.to === t1));
  };

  // State to track if user has deleted a wire at least once in level 0
  const [hasDeletedWire, setHasDeletedWire] = useState(false);

  const tutorialSteps = useMemo(() => [
    { id: 0, text: "Step 1: Connect Battery VCC (+) to Switch LINE", isDone: checkConnection('bat-pos', 'sw-in'), targets: ['bat-pos', 'sw-in'] },
    { id: 1, text: "Step 2: Connect Switch LOAD to LED A1 (+)", isDone: checkConnection('sw-out', 'led1-a'), targets: ['sw-out', 'led1-a'] },
    { id: 2, text: "Step 3: Connect LED K1 (-) to Battery GND (-)", isDone: checkConnection('led1-k', 'bat-neg'), targets: ['led1-k', 'bat-neg'] },
    { id: 3, text: "Step 4: Click a wire segment to delete it", isDone: hasDeletedWire, targets: [] },
    { id: 4, text: "Step 5: Toggle Switch to ON", isDone: switchClosed, targets: ['sw-toggle'] },
    { id: 5, text: "Step 6: Run Circuit to complete the test", isDone: status === 'success', targets: ['run-button'] }
  ], [wires, switchClosed, status, hasDeletedWire]);

  const currentStepIndex = useMemo(() => {
    const firstIncomplete = tutorialSteps.findIndex(s => !s.isDone);
    return firstIncomplete === -1 ? tutorialSteps.length - 1 : firstIncomplete;
  }, [tutorialSteps]);

  const currentTargets = tutorialSteps[currentStepIndex].targets;

  const showEditWarning = () => {
    setEditWarning(true);
    setTimeout(() => setEditWarning(false), 2000);
  };

  const getLedStyles = (compId: string, isActive: boolean) => {
    if (!isActive) return 'bg-slate-800 border-slate-700 shadow-none';
    switch (compId) {
      case 'led1': return 'bg-red-500 border-red-200 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse';
      case 'led2': return 'bg-green-500 border-green-200 shadow-[0_0_20px_rgba(34,197,94,0.8)] animate-pulse';
      case 'led3': return 'bg-blue-500 border-blue-200 shadow-[0_0_20px_rgba(59,130,246,0.8)] animate-pulse';
      default: return 'bg-yellow-400 border-yellow-200 shadow-[0_0_15px_#facc15]';
    }
  };

  const runSimulation = async () => {
    if (isSimulating || isProcessing) {
      setIsSimulating(false);
      setIsProcessing(false);
      setStatus('idle');
      setActiveLedIds([]);
      return;
    }

    const buildDirectedGraph = (includeLEDs: boolean) => {
      const adj = new Map<string, string[]>();
      allTerminals.forEach(t => adj.set(t.id, []));
      wires.forEach(w => {
        adj.get(w.from)?.push(w.to);
        adj.get(w.to)?.push(w.from);
      });
      if (switchClosed) {
        adj.get('sw-in')?.push('sw-out');
        adj.get('sw-out')?.push('sw-in');
      }
      if (includeLEDs) {
        components.filter(c => c.type === 'led').forEach(led => {
          adj.get(`${led.id}-a`)?.push(`${led.id}-k`);
        });
      }
      return adj;
    };

    const isPathPossible = (start: string, target: string, graph: Map<string, string[]>) => {
      const visited = new Set<string>();
      const queue = [start];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (curr === target) return true;
        if (visited.has(curr)) continue;
        visited.add(curr);
        (graph.get(curr) || []).forEach(n => queue.push(n));
      }
      return false;
    };

    const fullGraph = buildDirectedGraph(true);
    const wireOnlyGraph = buildDirectedGraph(false);

    const directShort = isPathPossible('bat-pos', 'bat-neg', wireOnlyGraph);
    if (directShort) {
      setStatus('short');
      setActiveLedIds([]);
      setIsSimulating(true);
      return;
    }

    const activeLeds = components.filter(c => c.type === 'led');
    const poweredLedIds = activeLeds.filter(led => {
      const canReachAnode = isPathPossible('bat-pos', `${led.id}-a`, fullGraph);
      const canReachGndFromCathode = isPathPossible(`${led.id}-k`, 'bat-neg', fullGraph);
      return canReachAnode && canReachGndFromCathode;
    }).map(l => l.id);

    setActiveLedIds(poweredLedIds);
    setIsSimulating(true);
    setIsProcessing(true);

    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsProcessing(false);

    const allPowered = poweredLedIds.length === activeLeds.length && activeLeds.length > 0;
    if (!allPowered) {
      setStatus('incomplete');
      return;
    }

    if (level === 2) {
      const isStrictParallel = activeLeds.every(currentLed => {
        const others = activeLeds.filter(o => o.id !== currentLed.id);
        const forbiddenTerminals = new Set(others.flatMap(o => o.terminals.map(t => t.id)));
        
        const canReachWithoutOthers = (start: string, target: string) => {
          const visited = new Set<string>();
          const queue = [start];
          while (queue.length > 0) {
            const curr = queue.shift()!;
            if (curr === target) return true;
            if (visited.has(curr) || (forbiddenTerminals.has(curr) && curr !== start && curr !== target)) continue;
            visited.add(curr);
            (fullGraph.get(curr) || []).forEach(n => queue.push(n));
          }
          return false;
        };
        return canReachWithoutOthers('bat-pos', `${currentLed.id}-a`) && canReachWithoutOthers(`${currentLed.id}-k`, 'bat-neg');
      });

      if (!isStrictParallel) {
        setStatus('mode_error');
        return;
      }
    }

    setStatus('success');
    // Minimal success auto-progression
    setTimeout(() => {
        onComplete();
    }, 2000);
  };

  const handleTerminalClick = (e: React.MouseEvent, tId: string) => {
    e.stopPropagation();
    if (isSimulating || isProcessing) {
        showEditWarning();
        return;
    }
    const tPos = getTerminalPos(tId);
    if (activeTerminal === null) {
      setActiveTerminal(tId);
      setCurrentPoints([tPos]);
    } else if (activeTerminal === tId) {
      setActiveTerminal(null);
      setCurrentPoints([]);
    } else {
      const newWire: Wire = {
        id: `wire-${Date.now()}`,
        from: activeTerminal,
        to: tId,
        points: [...currentPoints, tPos]
      };
      setWires([...wires, newWire]);
      setActiveTerminal(null);
      setCurrentPoints([]);
    }
  };

  const handleDeleteWire = (wireId: string) => {
    if (isSimulating || isProcessing) {
        showEditWarning();
        return;
    }
    setWires(prev => prev.filter(w => w.id !== wireId));
    if (level === 0) setHasDeletedWire(true);
  };

  const getTerminalPos = (id: string) => {
    const t = allTerminals.find(term => term.id === id);
    return t ? { x: t.x, y: t.y } : { x: 0, y: 0 };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const scaleX = 800 / rect.width;
      const scaleY = 450 / rect.height;
      setMousePos({ x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY });
    }
  };

  const generatePathData = (points: Point[]) => {
    if (points.length < 2) return "";
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) d += ` L ${points[i].x} ${points[i].y}`;
    return d;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">
              {level === 0 ? "Level 5: The Spark" : level === 1 ? "Level 6: Series Link" : "Level 7: Parallel Grid"}
            </h2>
            <p className="text-slate-400 text-sm max-w-lg italic">
              {level === 0 ? "Tutorial Sequence: Basic wiring and system controls." : 
               level === 1 ? "Module Cascading: Creating a contiguous circuit loop." :
               "Network Redundancy: Implementing parallel branch logic."}
            </p>
          </div>
          <div className="flex gap-2">
            <button 
              disabled={isProcessing}
              onClick={() => {setWires([]); setStatus('idle'); setIsSimulating(false); setActiveTerminal(null); setCurrentPoints([]); setActiveLedIds([]);}}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
            >Reset Grid</button>
            <button 
              disabled={isProcessing}
              onClick={runSimulation}
              className={`${isProcessing ? 'bg-yellow-600 animate-pulse' : isSimulating ? 'bg-red-600 hover:bg-red-500' : 'bg-blue-600 hover:bg-blue-500'} text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2 min-w-[140px] justify-center`}
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                  Processing...
                </>
              ) : isSimulating ? "Stop Simulation" : "Run Circuit"}
            </button>
          </div>
        </div>

        <div 
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onClick={() => {
            if (isSimulating || isProcessing) {
                showEditWarning();
                return;
            }
            if (activeTerminal) setCurrentPoints(prev => [...prev, mousePos]);
          }}
          className="relative aspect-[16/9] bg-slate-950 rounded-xl border border-slate-800 overflow-hidden cursor-crosshair select-none"
          style={{ backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)', backgroundSize: '20px 20px' }}
        >
          {/* Edit Warning Toast */}
          {editWarning && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-full text-xs font-bold z-[100] animate-bounce shadow-lg">
              Stop simulation to edit circuit!
            </div>
          )}

          {/* Tutorial UI */}
          {level === 0 && (
            <div className="absolute right-4 top-4 w-64 bg-slate-900/95 border border-slate-700 rounded-xl p-5 z-50 shadow-2xl backdrop-blur-md border-l-4 border-l-blue-600">
              <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4">Training Sequence</h4>
              <div className="space-y-3">
                {tutorialSteps.map((step, idx) => (
                  <div key={idx} className={`flex items-start gap-3 transition-all duration-300 ${idx === currentStepIndex ? 'opacity-100 scale-105' : 'opacity-30'}`}>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center mt-0.5 transition-colors border ${step.isDone ? 'bg-green-600 border-green-500' : 'bg-slate-800 border-slate-700'}`}>
                      {step.isDone ? (
                        <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span className={`text-[10px] leading-snug font-bold ${step.isDone ? 'text-slate-500 line-through' : 'text-slate-100'}`}>{step.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Minimal Success Overlay */}
          {status === 'success' && (
            <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
               <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
               LEVEL VERIFIED. INITIALIZING NEXT MODULE...
            </div>
          )}

          <svg viewBox="0 0 800 450" className="absolute inset-0 w-full h-full pointer-events-none">
            {wires.map(w => (
              <path
                key={w.id}
                d={generatePathData(w.points)}
                fill="none"
                stroke={isSimulating && activeLedIds.length > 0 ? '#22c55e' : '#475569'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`pointer-events-auto cursor-pointer hover:stroke-red-500 transition-all ${isSimulating ? 'animate-pulse opacity-80' : 'opacity-100'}`}
                onClick={(e) => { e.stopPropagation(); handleDeleteWire(w.id); }}
              />
            ))}
            {activeTerminal && (
              <path 
                d={generatePathData([...currentPoints, mousePos])}
                fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="4 2"
              />
            )}
          </svg>

          {components.map(comp => (
            <div 
              key={comp.id} 
              className="absolute bg-slate-900/90 border border-slate-700 rounded-lg p-3 shadow-lg flex flex-col items-center justify-between"
              style={{ 
                left: `${(Math.min(...comp.terminals.map(t => t.x)) - 20) / 800 * 100}%`,
                top: `${(Math.min(...comp.terminals.map(t => t.y)) - 10) / 450 * 100}%`,
                width: `${(Math.max(...comp.terminals.map(t => t.x)) - Math.min(...comp.terminals.map(t => t.x)) + 40) / 800 * 100}%`,
                minHeight: comp.type === 'led' ? '60px' : '80px'
              }}
            >
              <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1 text-center w-full">{comp.name}</div>
              {comp.type === 'switch' && (
                <div className="flex-1 flex items-center justify-center py-2">
                  <button 
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        if (isSimulating || isProcessing) { showEditWarning(); return; }
                        setSwitchClosed(!switchClosed); 
                    }}
                    className={`relative w-12 h-6 rounded-full transition-all duration-300 p-1 pointer-events-auto shadow-inner ${switchClosed ? 'bg-green-600 shadow-[0_0_10px_rgba(34,197,94,0.3)]' : 'bg-slate-800'} ${level === 0 && currentTargets.includes('sw-toggle') ? 'ring-4 ring-blue-500 animate-bounce' : ''}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full transition-transform duration-300 shadow-md ${switchClosed ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>
              )}
              {comp.type === 'led' && (
                <div className="flex-1 flex items-center justify-center py-1">
                  <div className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${getLedStyles(comp.id, isSimulating && activeLedIds.includes(comp.id))}`} />
                </div>
              )}
              {comp.type === 'power' && (
                <div className="flex-1 flex items-center justify-center py-1 text-red-500 font-black text-lg italic opacity-70">{level === 0 ? '1.5V' : '9V'}</div>
              )}
            </div>
          ))}

          {allTerminals.map(t => (
            <div 
              key={t.id}
              onClick={(e) => handleTerminalClick(e, t.id)}
              className={`absolute w-5 h-5 rounded-full border-2 cursor-pointer z-20 transition-all flex items-center justify-center -translate-x-1/2 -translate-y-1/2
                ${activeTerminal === t.id ? 'scale-125 border-white ring-4 ring-blue-500/30' : 'border-slate-800'}
                ${t.type === 'pos' ? 'bg-red-500 hover:bg-red-400 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-slate-700 hover:bg-slate-600'}
                ${level === 0 && currentTargets.includes(t.id) ? 'ring-4 ring-blue-400 animate-pulse scale-125' : ''}`}
              style={{ left: `${t.x / 800 * 100}%`, top: `${t.y / 450 * 100}%` }}
            >
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-400 font-mono font-bold whitespace-nowrap bg-slate-900/80 px-1 rounded pointer-events-none shadow-sm border border-slate-800/50">{t.label}</span>
              <div className="text-[9px] text-white font-black pointer-events-none">{t.type === 'pos' ? '+' : '-'}</div>
            </div>
          ))}

          {/* Error Banners remain full screen for high visibility of failure */}
          {status === 'short' && (
            <div className="absolute inset-0 bg-red-950/80 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300">
              <div className="text-center bg-slate-900 p-12 rounded-3xl border-4 border-red-600 shadow-2xl scale-110">
                <h3 className="text-6xl font-black text-red-500 mb-4 tracking-tighter italic">SHORT CIRCUIT</h3>
                <p className="text-white font-bold uppercase tracking-widest text-lg mb-8 opacity-80">Protection system tripped: Rail conflict detected.</p>
                <button onClick={() => {setStatus('idle'); setIsSimulating(false);}} className="bg-red-600 hover:bg-red-500 text-white px-10 py-4 rounded-xl font-black text-xl uppercase transition-all shadow-lg active:scale-95">Reset System</button>
              </div>
            </div>
          )}

          {status === 'mode_error' && (
            <div className="absolute inset-0 bg-orange-950/80 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300">
              <div className="text-center bg-slate-900 p-12 rounded-3xl border-4 border-orange-500 shadow-2xl">
                <h3 className="text-6xl font-black text-orange-500 mb-4 tracking-tighter">PARALLEL REQUIRED</h3>
                <p className="text-white font-bold uppercase tracking-widest text-lg mb-8 opacity-80">Topology Mismatch: LEDs are chained in series.</p>
                <button onClick={() => setStatus('idle')} className="bg-orange-600 hover:bg-orange-500 text-white px-10 py-4 rounded-xl font-black text-xl uppercase transition-all shadow-lg active:scale-95">Re-verify Grid</button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 font-mono text-[11px]">
             <div className="flex justify-between mb-2 pb-1 border-b border-slate-800"><span className="text-slate-500 uppercase font-bold tracking-widest">Diagnostic Stream</span><span className="text-slate-500">Values</span></div>
             <div className="flex justify-between"><span>GRID TOPOLOGY:</span><span className="text-blue-400 uppercase font-bold">{level === 2 ? 'Parallel Grid' : level === 1 ? 'Series Loop' : 'Introduction'}</span></div>
             <div className="flex justify-between"><span>POWER STATE:</span><span className={isSimulating ? 'text-green-500' : 'text-slate-500'}>{isSimulating ? 'ACTIVE' : 'STANDBY'}</span></div>
             <div className="flex justify-between"><span>SYSTEM HEALTH:</span><span className={status === 'short' ? 'text-red-500' : 'text-slate-500'}>{status === 'short' ? 'ERROR' : 'NOMINAL'}</span></div>
          </div>
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/50">
            <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-2 tracking-widest underline decoration-blue-500 underline-offset-4">Engineer's Handbook</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed italic">
              "To delete a wire, simply click on its segment. Remember: you cannot modify the circuit while the simulation is running. Stop the feed to make adjustments."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CircuitPuzzle;