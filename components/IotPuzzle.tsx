import React, { useState, useEffect } from 'react';

interface IotPuzzleProps {
  onComplete: () => void;
}

const IotPuzzle: React.FC<IotPuzzleProps> = ({ onComplete }) => {
  const [broker, setBroker] = useState('');
  const [port, setPort] = useState('');
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState<'IDLE' | 'CONNECTING' | 'CONNECTED' | 'ERROR'>('IDLE');
  const [terminalLogs, setTerminalLogs] = useState<string[]>(['[SYS] IoT Gateway initialized.', '[SYS] Waiting for network configuration...']);
  const [payloadCode, setPayloadCode] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const CORRECT_BROKER = "broker.icreate.io";
  const CORRECT_PORT = "1883";
  const CORRECT_TOPIC = "v1/node/security/feed";
  const SECRET_KEY = "XP-882";

  const handleConnect = () => {
    if (status === 'CONNECTED' || status === 'CONNECTING') return;

    setStatus('CONNECTING');
    setTerminalLogs(prev => [...prev, `> mosquitto_sub -h ${broker || 'null'} -p ${port || '0'} -t ${topic || 'null'}`]);

    setTimeout(() => {
      if (broker === CORRECT_BROKER && port === CORRECT_PORT && topic === CORRECT_TOPIC) {
        setStatus('CONNECTED');
        setTerminalLogs(prev => [
          ...prev,
          '[OK] TCP Handshake established.',
          '[OK] MQTT Connection Accepted (Return Code 0).',
          '[OK] Subscribed to topic: ' + topic,
          '[DATA] Receiving stream...',
          `[MSG] {"timestamp": ${Date.now()}, "node_id": "IC_08", "payload": {"status": "ACTIVE", "override_key": "${SECRET_KEY}"}}`
        ]);
      } else {
        setStatus('ERROR');
        if (broker !== CORRECT_BROKER) setTerminalLogs(prev => [...prev, '[ERR] DNS Lookup failed: Unknown broker address.']);
        else if (port !== CORRECT_PORT) setTerminalLogs(prev => [...prev, '[ERR] Socket timeout: Port closed or filtered.']);
        else setTerminalLogs(prev => [...prev, '[ERR] ACL Denied: No permissions for this topic path.']);
        
        setTimeout(() => setStatus('IDLE'), 2000);
      }
    }, 1500);
  };

  const handleVerifyKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (payloadCode.trim().toUpperCase() === SECRET_KEY) {
      setIsSuccess(true);
      setTerminalLogs(prev => [...prev, '[SUCCESS] Authentication key verified. Level 4 Cleared.']);
      setTimeout(onComplete, 2500);
    } else {
      setTerminalLogs(prev => [...prev, '[ERR] Invalid Override Key. Access Denied.']);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {isSuccess && (
          <div className="absolute inset-x-0 top-0 bg-green-500/90 text-white py-3 text-center font-black text-xl z-[110] animate-in slide-in-from-top duration-500 tracking-widest flex items-center justify-center gap-4">
             <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
             IOT LINK ESTABLISHED. PROTOCOL SECURED.
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tighter">Level 4: The IoT Edge Bridge</h2>
          <p className="text-slate-400 text-xs italic max-w-2xl">
            A remote sensor node is broadcasting critical override data. Configure your MQTT client to connect to the <span className="text-blue-400 font-bold">iCreate Global Broker</span> on the standard <span className="text-blue-400 font-bold">unencrypted port</span> and subscribe to the <span className="text-blue-400 font-bold">Security Feed</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
             <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Broker Address</label>
                  <select 
                    value={broker} 
                    onChange={e => setBroker(e.target.value)}
                    disabled={status === 'CONNECTED' || status === 'CONNECTING'}
                    className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-sm outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="">Select Broker...</option>
                    <option value="localhost">localhost (127.0.0.1)</option>
                    <option value="broker.icreate.io">broker.icreate.io</option>
                    <option value="mqtt.eclipseprojects.io">mqtt.eclipseprojects.io</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Service Port</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 8080"
                    value={port}
                    onChange={e => setPort(e.target.value)}
                    disabled={status === 'CONNECTED' || status === 'CONNECTING'}
                    className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-sm font-mono outline-none focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Subscription Topic</label>
                  <select 
                    value={topic} 
                    onChange={e => setTopic(e.target.value)}
                    disabled={status === 'CONNECTED' || status === 'CONNECTING'}
                    className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-sm outline-none focus:border-blue-500 transition-all"
                  >
                    <option value="">Select Topic Path...</option>
                    <option value="v1/node/telemetry/temp">v1/node/telemetry/temp</option>
                    <option value="v1/node/security/feed">v1/node/security/feed</option>
                    <option value="home/livingroom/light">home/livingroom/light</option>
                    <option value="icreate/iot/broadcast">icreate/iot/broadcast</option>
                  </select>
                </div>
             </div>

             <button 
                onClick={handleConnect}
                disabled={status === 'CONNECTING' || status === 'CONNECTED' || !broker || !port || !topic}
                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-xl
                  ${status === 'CONNECTED' ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/20'}
                  disabled:opacity-50
                `}
             >
                {status === 'CONNECTING' ? 'Attempting Connection...' : status === 'CONNECTED' ? 'Bridge Active' : 'Establish MQTT Link'}
             </button>

             {status === 'CONNECTED' && (
               <form onSubmit={handleVerifyKey} className="pt-6 border-t border-slate-800 animate-in fade-in zoom-in duration-500">
                  <label className="block text-[10px] font-black text-orange-500 uppercase tracking-widest mb-3">Extract Override Key from Payload</label>
                  <div className="flex gap-2">
                    <input 
                      required
                      type="text"
                      placeholder="Enter key..."
                      value={payloadCode}
                      onChange={e => setPayloadCode(e.target.value)}
                      className="flex-1 bg-slate-900 border border-orange-500/30 p-3 rounded-xl text-white text-sm font-mono outline-none focus:border-orange-500 transition-all"
                    />
                    <button type="submit" className="bg-orange-600 hover:bg-orange-500 text-white px-6 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all">Verify</button>
                  </div>
               </form>
             )}
          </div>

          <div className="bg-black rounded-2xl border-2 border-slate-800 flex flex-col overflow-hidden shadow-inner h-[400px]">
            <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex justify-between items-center">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gateway Log Console</span>
               <div className="flex gap-1">
                  <div className={`w-2 h-2 rounded-full ${status === 'CONNECTED' ? 'bg-green-500 animate-pulse' : status === 'ERROR' ? 'bg-red-500' : 'bg-slate-700'}`}></div>
               </div>
            </div>
            <div className="flex-1 p-4 font-mono text-[11px] overflow-y-auto space-y-1 custom-scrollbar">
               {terminalLogs.map((log, i) => (
                 <div key={i} className={
                   log.startsWith('[OK]') ? 'text-green-500' :
                   log.startsWith('[ERR]') ? 'text-red-500' :
                   log.startsWith('[MSG]') ? 'text-blue-400' :
                   log.startsWith('[SUCCESS]') ? 'text-green-400 font-bold underline' :
                   log.startsWith('>') ? 'text-slate-300' : 'text-slate-600'
                 }>
                   {log}
                 </div>
               ))}
               {status === 'CONNECTING' && <div className="text-blue-500 animate-pulse">Scanning ports...</div>}
            </div>
          </div>
        </div>

        <div className="mt-8 p-6 bg-slate-950/50 rounded-xl border border-slate-800/50">
            <h4 className="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">Network Engineer Notes</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-[11px]">
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">MQTT BROKER</div>
                    <p className="text-slate-500 leading-relaxed italic">The central hub for all club IoT data is located at <span className="text-blue-400 not-italic">broker.icreate.io</span>.</p>
                </div>
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">DEFAULT PORT</div>
                    <p className="text-slate-500 leading-relaxed italic">Standard MQTT (unencrypted) typically uses port <span className="text-blue-400 not-italic">1883</span>. Secure MQTTS uses 8883.</p>
                </div>
                <div className="space-y-1">
                    <div className="text-slate-300 font-bold">TOPIC STRUCTURE</div>
                    <p className="text-slate-500 leading-relaxed italic">Topics are hierarchical. Ensure you use the exact path for the <span className="text-blue-400 not-italic">Security Feed</span>.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default IotPuzzle;