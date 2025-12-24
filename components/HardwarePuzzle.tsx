
import React, { useState, useRef } from 'react';
import { verifyHardwareIdentity, getPuzzleHint } from '../services/gemini';

interface HardwarePuzzleProps {
  onComplete: () => void;
}

const HardwarePuzzle: React.FC<HardwarePuzzleProps> = ({ onComplete }) => {
  const [image, setImage] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVerify = async () => {
    if (!image || !description) return;
    setLoading(true);
    setFeedback(null);
    try {
      const base64Data = image.split(',')[1];
      const result = await verifyHardwareIdentity(base64Data, description);
      
      if (result.isCorrect) {
        setFeedback("IDENTIFIED: Success! " + result.feedback);
        setTimeout(onComplete, 2000);
      } else {
        setFeedback("ERROR: " + result.feedback);
      }
    } catch (err) {
      console.error(err);
      setFeedback("Sensor Malfunction. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchHint = async () => {
    setLoading(true);
    try {
      const h = await getPuzzleHint(8, "The student is identifying a mystery component. They provided: " + description);
      setHint(h);
    } catch (e) {
      setHint("The AI is recharging. Try thinking like an electronics engineer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Level 8: Component Recognition</h2>
        <p className="text-slate-400">Show the AI a piece of hardware from your kit (or any electronics component) and name it. The AI will verify your knowledge.</p>
      </div>

      <div className="space-y-6">
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="aspect-video bg-slate-950 rounded-xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition-colors overflow-hidden relative group"
        >
          {image ? (
            <>
              <img src={image} alt="Component" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="text-white font-bold">Replace Image</span>
              </div>
            </>
          ) : (
            <div className="text-center p-6">
              <svg className="w-12 h-12 text-slate-600 mb-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-slate-500">Capture or Upload Component</p>
            </div>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileChange} 
          />
        </div>

        <div>
          <label className="block text-slate-400 text-xs font-bold uppercase mb-2">What is this component?</label>
          <input
            type="text"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g., Ceramic Capacitor, Arduino Nano, Jumper Wire..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleVerify}
            disabled={loading || !image || !description}
            className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white font-bold py-3 rounded-lg transition-all"
          >
            {loading ? 'Analyzing...' : 'Scan Component'}
          </button>
          
          <button
            onClick={fetchHint}
            disabled={loading}
            className="px-6 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg border border-slate-700 transition-all"
          >
            Ask AI Assistant
          </button>
        </div>

        {feedback && (
          <div className={`p-4 rounded-lg border ${feedback.includes('ERROR') ? 'bg-red-500/10 border-red-500 text-red-400' : 'bg-green-500/10 border-green-500 text-green-400'} font-medium`}>
            {feedback}
          </div>
        )}

        {hint && (
          <div className="p-4 rounded-lg border bg-blue-500/10 border-blue-500 text-blue-400 text-sm italic">
            <strong>Assistant:</strong> {hint}
          </div>
        )}
      </div>
    </div>
  );
};

export default HardwarePuzzle;
