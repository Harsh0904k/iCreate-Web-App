import React, { useState, useEffect, useMemo, useRef } from 'react';
import { User, ClubStats, CertificateConfig, ClubBranding } from '../types';
import jsPDF from 'https://esm.sh/jspdf@2.5.1';
import html2canvas from 'https://esm.sh/html2canvas@1.4.1';
import JSZip from 'https://esm.sh/jszip@3.10.1';
import { 
  collection, 
  doc, 
  setDoc, 
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { db } from '../firebase';
import { motion, AnimatePresence } from 'framer-motion';

interface Participant {
  id: string;
  name: string;
  reg: string;
  authToken: string;
  serial: string;
  username?: string; 
}

interface CertificateProps {
  user?: User; 
  clubStats: ClubStats;
  onClose: () => void;
  canEdit?: boolean;
  initialParticipants?: Participant[];
  onSaved?: () => void;
  initialEventName?: string;
  groupId?: string;
  initialConfig?: CertificateConfig;
  isTemplateEditor?: boolean;
  onSaveTemplate?: (config: CertificateConfig) => void;
  clubBranding?: ClubBranding;
}

const Certificate: React.FC<CertificateProps> = ({ 
  user, 
  clubStats, 
  onClose, 
  canEdit = false, 
  initialParticipants, 
  onSaved,
  initialEventName,
  groupId,
  initialConfig,
  isTemplateEditor = false,
  onSaveTemplate,
  clubBranding
}) => {
  const [isEditMode, setIsEditMode] = useState(isTemplateEditor);
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [bulkInput, setBulkInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showAwardPrompt, setShowAwardPrompt] = useState(false);
  const [awardTypeInput, setAwardTypeInput] = useState(initialConfig?.certType || "Achievement");
  const [pendingSyncType, setPendingSyncType] = useState<'single' | 'batch' | null>(null);
  
  const [participants, setParticipants] = useState<Participant[]>([]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Professional Branding Section
  const [clubName, setClubName] = useState(initialConfig?.clubName || "iCREATE CLUB");
  const [headerSubtext, setHeaderSubtext] = useState(initialConfig?.headerSubtext || "Center for Engineering Excellence • VIT Bhopal University");
  const [collegeLogoUrl, setCollegeLogoUrl] = useState(initialConfig?.collegeLogoUrl || clubBranding?.collegeLogo || "");
  const [clubLogoUrl, setClubLogoUrl] = useState(initialConfig?.clubLogoUrl || clubBranding?.clubLogo || "");
  
  // Content Titles
  const [titlePrefix, setTitlePrefix] = useState(initialConfig?.titlePrefix || "Certificate of");
  const [certType, setCertType] = useState(initialConfig?.certType || "Achievement");
  const [mainTitle, setMainTitle] = useState(initialConfig?.mainTitle || initialEventName || "Official Recognition");
  
  // Recipient Metadata
  const [recipientLabel, setRecipientLabel] = useState(initialConfig?.recipientLabel || "This is to certify that");
  const [idLabel, setIdLabel] = useState(initialConfig?.idLabel || "REG NO:");
  
  // Main Content
  const [description, setDescription] = useState(
    initialConfig?.description || "For demonstrating exceptional technical proficiency and innovation during the designated engineering sequence. Their commitment to excellence and problem-solving is hereby recognized by the iCreate community."
  );
  
  // Signature & Footer Section
  const [facultyNameOverride, setFacultyNameOverride] = useState(initialConfig?.facultyNameOverride || clubStats?.facultyName || "FACULTY NAME");
  const [signatureRole, setSignatureRole] = useState(initialConfig?.signatureRole || "Faculty Coordinator");
  const [dateLabel, setDateLabel] = useState(initialConfig?.dateLabel || "Date of Issue");
  const [footerLeft, setFooterLeft] = useState(initialConfig?.footerLeft || "Verification ID:");
  const [footerRight, setFooterRight] = useState(initialConfig?.footerRight || "Issued by iCREATE Executive Council • VIT Bhopal");

  useEffect(() => {
    if (!isTemplateEditor && user?.registration?.certificateConfig) {
      const c = user.registration.certificateConfig;
      if (c.clubName) setClubName(c.clubName);
      if (c.headerSubtext) setHeaderSubtext(c.headerSubtext);
      if (c.titlePrefix) setTitlePrefix(c.titlePrefix);
      if (c.certType) {
        setCertType(c.certType);
        setAwardTypeInput(c.certType);
      }
      if (c.mainTitle && !initialEventName) setMainTitle(c.mainTitle);
      if (c.recipientLabel) setRecipientLabel(c.recipientLabel);
      if (c.idLabel) setIdLabel(c.idLabel);
      if (c.description) setDescription(c.description);
      if (c.facultyNameOverride) setFacultyNameOverride(c.facultyNameOverride);
      if (c.signatureRole) setSignatureRole(c.signatureRole);
      if (c.dateLabel) setDateLabel(c.dateLabel);
      if (c.footerLeft) setFooterLeft(c.footerLeft);
      if (c.footerRight) setFooterRight(c.footerRight);
      if (c.collegeLogoUrl) setCollegeLogoUrl(c.collegeLogoUrl);
      if (c.clubLogoUrl) setClubLogoUrl(c.clubLogoUrl);
    } else if (!isTemplateEditor && !initialConfig) {
        // Fallback to global branding if no specific template config exists
        if (clubBranding?.collegeLogo) setCollegeLogoUrl(clubBranding.collegeLogo);
        if (clubBranding?.clubLogo) setClubLogoUrl(clubBranding.clubLogo);
    }

    if (initialParticipants && initialParticipants.length > 0) {
      const withSerials = initialParticipants.map(p => ({
        ...p,
        serial: p.serial || `IC/2025/CERT/${Math.random().toString(36).substring(2, 7).toUpperCase()}`
      }));
      setParticipants(withSerials);
      if (withSerials.length > 1) {
        setIsEditMode(true); 
      }
    } else if (participants.length === 0) {
      const existingSerial = user?.registration?.certificateNumber;
      const newSerial = existingSerial || `IC/2025/CERT/${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      
      setParticipants([
        { 
          id: 'initial', 
          name: user?.registration?.name || "PARTICIPANT NAME", 
          reg: user?.registration?.regNumber || "00000000",
          authToken: user?.username?.toUpperCase() || "CREDENTIAL_ID",
          serial: newSerial,
          username: user?.username
        }
      ]);
    }
  }, [user, initialParticipants, initialEventName, isTemplateEditor, initialConfig, clubBranding]);

  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  const getCurrentConfig = (): CertificateConfig => ({
    clubName: (clubName || "").trim(),
    headerSubtext: (headerSubtext || "").trim(),
    titlePrefix: (titlePrefix || "").trim(),
    certType: (awardTypeInput || "").trim(),
    mainTitle: (mainTitle || "").trim(),
    recipientLabel: (recipientLabel || "").trim(),
    idLabel: (idLabel || "").trim(),
    description: (description || "").trim(),
    facultyNameOverride: (facultyNameOverride || "").trim(),
    signatureRole: (signatureRole || "").trim(),
    dateLabel: (dateLabel || "").trim(),
    footerLeft: (footerLeft || "").trim(),
    footerRight: (footerRight || "").trim(),
    collegeLogoUrl: (collegeLogoUrl || "").trim(),
    clubLogoUrl: (clubLogoUrl || "").trim()
  });

  const handleDownloadSinglePDF = async () => {
    setIsGenerating(true);
    setProgress(0);
    await document.fonts.ready;
    
    try {
      const page = document.querySelector('.certificate-inner') as HTMLElement;
      const participant = participants[0];
      
      const canvas = await html2canvas(page, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 1122,
        height: 793,
        windowWidth: 1122,
        windowHeight: 793,
      });

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1122, 793]
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      pdf.addImage(imgData, 'PNG', 0, 0, 1122, 793, undefined, 'FAST');
      
      // Add clickable link over the website URL
      // Coordinates: Left padding 96px, near bottom 735px
      pdf.link(96, 735, 120, 20, { url: 'https://icreate-vitb.web.app' });
      
      pdf.save(`Certificate_${participant.name.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error("PDF Generation Error:", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const initiateSync = (type: 'single' | 'batch') => {
    if (!canEdit) return;
    setPendingSyncType(type);
    setShowAwardPrompt(true);
  };

  const performFinalSync = async () => {
    setShowAwardPrompt(false);
    setCertType(awardTypeInput);

    if (pendingSyncType === 'single') {
      await performSingleSync();
    } else if (pendingSyncType === 'batch') {
      await performBatchSync();
    }
  };

  const performSingleSync = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    const config = getCurrentConfig();
    const participant = participants[0];
    const canProceed = participants.length === 1 && (user || participant?.username);

    try {
      if (canProceed) {
        const currentSerial = participant.serial;
        const targetUsername = user?.username || participant.username;

        if (targetUsername) {
          const collections = ['core_team', 'admins', 'students'];

          for (const col of collections) {
            try {
              const uRef = doc(db, col, targetUsername);
              await updateDoc(uRef, {
                'registration.certificateIssued': true,
                'registration.certificateNumber': currentSerial,
                'registration.certificateConfig': config
              });
            } catch (e) {}
          }
        }

        const certRecordId = `${participant.reg}_${currentSerial.replace(/\//g, '_')}`;
        await setDoc(doc(db, "issued_certificates", certRecordId), {
          recipientName: participant.name,
          regNumber: participant.reg,
          certificateNumber: currentSerial,
          issuedAt: serverTimestamp(),
          batchId: `single_${Date.now()}`,
          groupId: groupId || null,
          awardType: awardTypeInput, 
          organization: clubName,
          eventName: mainTitle,
          customConfig: config
        });

        setSyncSuccess(true);
      } else {
        alert("Configuration mismatch: Expected single participant profile.");
      }
    } catch (error) {
      console.error("Save Error:", error);
      alert("System Error: Failed to commit changes to cloud registry.");
    } finally {
      setIsGenerating(false);
    }
  };

  const performBatchSync = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    await document.fonts.ready;
    
    const zip = new JSZip();
    const folder = zip.folder("Certificates");
    const config = getCurrentConfig();
    
    try {
      const pages = document.querySelectorAll('.certificate-inner');
      
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        const participant = participants[i];
        const currentSerial = participant.serial;
        
        setProgress(i + 1);

        const certRecordId = `${participant.reg}_${currentSerial.replace(/\//g, '_')}`;
        await setDoc(doc(db, "issued_certificates", certRecordId), {
          recipientName: participant.name,
          regNumber: participant.reg,
          certificateNumber: currentSerial,
          issuedAt: serverTimestamp(),
          batchId: `batch_${Date.now()}`,
          groupId: groupId || null,
          awardType: awardTypeInput, 
          organization: clubName,
          eventName: mainTitle,
          customConfig: config
        });

        if (participant.username) {
          const collections = ['core_team', 'admins', 'students'];
          for (const col of collections) {
            try {
              const uRef = doc(db, col, participant.username);
              await updateDoc(uRef, {
                'registration.certificateIssued': true,
                'registration.certificateNumber': currentSerial,
                'registration.certificateConfig': config
              });
            } catch (e) {}
          }
        }

        const canvas = await html2canvas(page, {
          scale: 3,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: 1122,
          height: 793,
          windowWidth: 1122,
          windowHeight: 793,
        });

        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'px',
          format: [1122, 793]
        });

        const imgData = canvas.toDataURL('image/png', 1.0);
        pdf.addImage(imgData, 'PNG', 0, 0, 1122, 793, undefined, 'FAST');
        
        // Add clickable link over the website URL
        pdf.link(96, 735, 120, 20, { url: 'https://icreate-vitb.web.app' });
        
        const pdfBlob = pdf.output('blob');
        const filename = `${participant.name.replace(/\s+/g, '_')}_${participant.reg}.pdf`;
        folder?.file(filename, pdfBlob);
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.href = url;
      link.download = `iCreate_Certificates_Batch_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setSyncSuccess(true);
    } catch (error) {
      console.error("ZIP Generation/Save Error:", error);
      alert("Failed to bundle certificates. Ensure stable network connection.");
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  const handleFinalize = () => {
    if (onSaved) onSaved();
    onClose();
  };

  const handleAddParticipant = () => {
    if (!canEdit) return;
    setParticipants([...participants, { 
      id: Math.random().toString(36).substr(2, 9), 
      name: "NEW PARTICIPANT", 
      reg: "00000000",
      authToken: "CREDENTIAL_ID",
      serial: `IC/2025/CERT/${Math.random().toString(36).substring(2, 7).toUpperCase()}`
    }]);
  };

  const handleRemoveParticipant = (id: string) => {
    if (!canEdit || participants.length <= 1) return;
    setParticipants(participants.filter(p => p.id !== id));
  };

  const updateParticipant = (id: string, field: keyof Participant, value: string) => {
    if (!canEdit) return;
    setParticipants(participants.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleBulkParse = () => {
    if (!canEdit) return;
    const lines = bulkInput.split('\n').filter(line => line.trim() !== "");
    const newParticipants: Participant[] = lines.map(line => {
      const parts = line.split(',').map(s => s.trim());
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: parts[0] || "PARTICIPANT NAME",
        reg: parts[1] || "00000000",
        authToken: parts[2] || "CREDENTIAL_ID",
        serial: `IC/2025/CERT/${Math.random().toString(36).substring(2, 7).toUpperCase()}`
      };
    });
    if (newParticipants.length > 0) {
      setParticipants(newParticipants);
      setIsBulkMode(false);
      setBulkInput("");
    }
  };

  const today = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="certificate-root-container fixed inset-0 z-[300] bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center overflow-hidden">
      
      <AnimatePresence>
        {syncSuccess && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[600] bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 40 }} animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-slate-800 p-12 rounded-[3.5rem] w-full max-w-xl shadow-[0_0_100px_rgba(34,197,94,0.15)] text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-green-500 to-blue-500"></div>
              
              <motion.div 
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring" }}
                className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-500/30"
              >
                <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>
              </motion.div>

              <h2 className="text-4xl font-black text-white uppercase tracking-tighter mb-4">Sync Successful</h2>
              <p className="text-slate-400 text-lg mb-10 italic leading-relaxed">
                The technical credentials for <span className="text-white font-bold">{participants.length}</span> recipient(s) have been verified and pushed to the global registry. {participants.length > 1 ? 'A ZIP archive has been generated for distribution.' : 'The individual record is now active.'}
              </p>

              <div className="grid grid-cols-2 gap-4 mb-10">
                 <div className="bg-slate-950/50 p-4 rounded-3xl border border-slate-800">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Records Synced</div>
                    <div className="text-2xl font-mono text-green-400 font-black">{participants.length}</div>
                 </div>
                 <div className="bg-slate-950/50 p-4 rounded-3xl border border-slate-800">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Registry Status</div>
                    <div className="text-sm font-bold text-blue-400 uppercase tracking-widest">Live & Verified</div>
                 </div>
              </div>

              <button 
                onClick={handleFinalize}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-blue-900/30 transition-all active:scale-95"
              >
                Return to Terminal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAwardPrompt && canEdit && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[500] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-slate-800 p-10 rounded-[2.5rem] w-full max-w-lg shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">Award Designation</h3>
              <p className="text-slate-400 text-sm mb-8 italic">Specify the official classification for {pendingSyncType === 'batch' ? `this batch of ${participants.length}` : 'this'} certificate record.</p>
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Classification Type</label>
                  <input 
                    autoFocus 
                    type="text" 
                    value={awardTypeInput} 
                    onChange={(e) => setAwardTypeInput(e.target.value)} 
                    placeholder="e.g. Achievement, Excellence, Winner..."
                    className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-500 shadow-inner font-bold uppercase tracking-widest" 
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button onClick={performFinalSync} className="flex-1 bg-blue-600 hover:bg-blue-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-blue-900/20 transition-all active:scale-95">Proceed & Sync Registry</button>
                  <button onClick={() => { setShowAwardPrompt(false); setPendingSyncType(null); }} className="flex-1 bg-slate-800 hover:bg-slate-700 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300 transition-all">Cancel</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {isGenerating && (
        <div className="fixed inset-0 z-[400] bg-slate-950/95 backdrop-blur-3xl flex flex-col items-center justify-center p-10">
           <div className="w-full max-md max-w-md text-center space-y-8">
              <div className="relative w-32 h-32 mx-auto">
                 <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
                 <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
                 <div className="absolute inset-0 flex items-center justify-center font-mono text-xl font-black text-white">{participants.length > 1 ? Math.floor((progress / participants.length) * 100) : '...'}%</div>
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-white uppercase tracking-widest">{participants.length > 1 ? 'Processing & Syncing' : 'Generating PDF'}</h3>
                {participants.length > 1 && <p className="text-slate-400 font-medium text-sm">Registry Snapshot: {progress} of {participants.length}</p>}
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                 <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${(progress / participants.length) * 100}%` }} />
              </div>
           </div>
        </div>
      )}

      <div className="w-full bg-slate-900/60 border-b border-slate-800 p-4 flex flex-wrap justify-center items-center gap-4 z-50 shrink-0">
        <div className="flex gap-3">
          {isTemplateEditor ? (
            <button 
              onClick={() => onSaveTemplate?.(getCurrentConfig())}
              className="bg-blue-600 hover:bg-blue-500 text-white px-12 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl flex items-center gap-3 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/></svg>
              Save Batch Template
            </button>
          ) : canEdit ? (
            <>
              <button onClick={() => initiateSync(participants.length > 1 ? 'batch' : 'single')} disabled={isGenerating} className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl flex items-center gap-3 active:scale-95 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                {participants.length > 1 ? 'Sync Team Batch' : 'Save & Sync'}
              </button>
              <button onClick={() => setIsEditMode(!isEditMode)} className={`${isEditMode ? 'bg-slate-700' : 'bg-slate-800'} hover:bg-slate-700 text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl flex items-center gap-3 active:scale-95`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                {isEditMode ? 'Close Editor' : 'Edit Certificate'}
              </button>
            </>
          ) : (
            <button onClick={handleDownloadSinglePDF} disabled={isGenerating} className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl flex items-center gap-3 active:scale-95 disabled:opacity-50">
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
               Download Certificate
            </button>
          )}
          <button onClick={onClose} className="bg-slate-900 border border-slate-800 text-slate-500 hover:text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] active:scale-95">Exit</button>
        </div>
      </div>

      <div 
        ref={scrollAreaRef}
        className="certificate-scroll-area flex-1 w-full overflow-auto flex flex-col xl:flex-row items-start justify-start xl:justify-center p-6 md:p-12 gap-8 md:gap-12 custom-scrollbar"
      >
        
        {isEditMode && canEdit && (
          <div className="w-full xl:w-[420px] bg-slate-900 border border-slate-800 p-8 rounded-[3rem] animate-in slide-in-from-left duration-500 space-y-8 shadow-2xl shrink-0 overflow-y-auto max-h-[calc(100vh-10rem)] custom-scrollbar">
            
            <div className="space-y-6">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-slate-800 pb-2">Branding & Header</h4>
               <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Club Name</label>
                    <input type="text" value={clubName} onChange={e => setClubName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Subtext</label>
                    <input type="text" value={headerSubtext} onChange={e => setHeaderSubtext(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
               </div>
            </div>

            <div className="space-y-6">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-slate-800 pb-2">Institutional Logos</h4>
               <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">College Logo URL (Top-Left)</label>
                    <input type="text" value={collegeLogoUrl} onChange={e => setCollegeLogoUrl(e.target.value)} placeholder="https://...png" className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Club Logo URL (Top-Right)</label>
                    <input type="text" value={clubLogoUrl} onChange={e => setClubLogoUrl(e.target.value)} placeholder="https://...png" className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
               </div>
            </div>

            <div className="space-y-6">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-slate-800 pb-2">Certificate Titles</h4>
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Prefix</label>
                    <input type="text" value={titlePrefix} onChange={e => setTitlePrefix(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Type</label>
                    <input type="text" value={certType} onChange={e => setCertType(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
               </div>
               <div>
                 <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Main Event Title</label>
                 <input type="text" value={mainTitle} onChange={e => setMainTitle(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
               </div>
            </div>

            <div className="space-y-6">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-slate-800 pb-2">Recipient Info</h4>
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Label</label>
                    <input type="text" value={recipientLabel} onChange={e => setRecipientLabel(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">ID Label</label>
                    <input type="text" value={idLabel} onChange={e => setIdLabel(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
               </div>
               <div>
                  <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Main Description</label>
                  <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] leading-relaxed outline-none resize-none" />
               </div>
            </div>

            {!isTemplateEditor && (
              <div className="space-y-6">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Registry (Participants)</h4>
                  <button onClick={() => setIsBulkMode(!isBulkMode)} className="text-[9px] font-bold text-slate-400 hover:text-white underline uppercase">{isBulkMode ? "Form Editor" : "Paste CSV"}</button>
                </div>
                {isBulkMode ? (
                  <div className="space-y-4">
                    <textarea value={bulkInput} onChange={(e) => setBulkInput(e.target.value)} rows={5} placeholder="Name, RegID..." className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white text-[10px] font-mono outline-none focus:border-blue-500 resize-none" />
                    <button onClick={handleBulkParse} className="w-full bg-blue-600 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest text-white">Parse & Sync</button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="max-h-[180px] overflow-y-auto pr-2 custom-scrollbar space-y-3">
                      {participants.map((p) => (
                        <div key={p.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 relative group">
                          <button onClick={() => handleRemoveParticipant(p.id)} className="absolute top-2 right-2 text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
                          <div className="grid grid-cols-2 gap-4">
                            <div><input type="text" value={p.name} onChange={e => updateParticipant(p.id, 'name', e.target.value)} className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-white text-[10px] outline-none" placeholder="Name" /></div>
                            <div><input type="text" value={p.reg} onChange={e => updateParticipant(p.id, 'reg', e.target.value)} className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-white text-[10px] outline-none" placeholder="Reg ID" /></div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={handleAddParticipant} className="w-full border-2 border-dashed border-slate-800 py-3 rounded-xl text-[9px] font-black uppercase text-slate-500 hover:border-blue-500 hover:text-blue-500 flex items-center justify-center gap-2">Add Participant</button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-6 pt-4">
               <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-slate-800 pb-2">Footer & Signatures</h4>
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Coordinator Name</label>
                    <input type="text" value={facultyNameOverride} onChange={e => setFacultyNameOverride(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Signature Role</label>
                    <input type="text" value={signatureRole} onChange={e => setSignatureRole(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Date Label</label>
                    <input type="text" value={dateLabel} onChange={e => setDateLabel(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Verification Prefix</label>
                    <input type="text" value={footerLeft} onChange={e => setFooterLeft(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
                  </div>
               </div>
               <div>
                  <label className="text-[8px] font-black text-slate-500 uppercase mb-1 block">Footer Organization Tag</label>
                  <input type="text" value={footerRight} onChange={e => setFooterRight(e.target.value)} className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl text-white text-[10px] outline-none" />
               </div>
            </div>
          </div>
        )}

        <div className="certificate-pages-container flex-1 flex flex-col items-center gap-12 min-w-0">
          {participants.map((participant) => (
            <div key={participant.id} className="certificate-page-wrapper relative w-full flex items-center justify-center py-2 animate-in fade-in zoom-in duration-700">
              <div 
                className="certificate-scale-container origin-top transition-transform duration-500"
                style={{ 
                  transform: `scale(clamp(0.2, calc(100vw / 1200), 1))`,
                  width: '1122px',
                  height: '793px'
                }}
              >
                <div className="certificate-inner relative w-[1122px] h-[793px] bg-white text-slate-900 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.5)] overflow-hidden border-[1.2rem] border-slate-950 box-border">
                  <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
                    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                      <defs><pattern id={`pattern-${participant.id}`} width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40 L40 0 M-10 10 L10 -10 M30 50 L50 30" fill="none" stroke="currentColor" strokeWidth="1" /></pattern></defs>
                      <rect width="100%" height="100%" fill={`url(#pattern-${participant.id})`} />
                    </svg>
                  </div>

                  <div className="absolute top-12 left-16 w-44 h-44 flex items-center justify-start">
                    {collegeLogoUrl ? (
                      <img src={collegeLogoUrl} alt="College Logo" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="w-full h-full border-2 border-dashed border-slate-100 flex items-center justify-center text-[8px] text-slate-300 font-bold uppercase">College Logo</div>
                    )}
                  </div>

                  <div className="absolute top-12 right-16 w-44 h-44 flex items-center justify-end">
                    {clubLogoUrl ? (
                      <img src={clubLogoUrl} alt="Club Logo" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="w-full h-full border-2 border-dashed border-slate-100 flex items-center justify-center text-[8px] text-slate-300 font-bold uppercase">Club Logo</div>
                    )}
                  </div>

                  <div className="relative h-full flex flex-col items-center pt-11 pb-12 px-24 text-center box-border">
                    <div className="w-full flex flex-col items-center mb-6 box-border">
                      <div className="text-3xl font-black tracking-tighter uppercase leading-none mb-1">{clubName}</div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400 mb-6">{headerSubtext}</div>
                      <div className="h-px w-1/2 bg-slate-100 mb-8"></div>
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.5em]">{titlePrefix} {certType}</div>
                        <h1 className="text-5xl font-black tracking-tighter uppercase leading-tight">{mainTitle}</h1>
                      </div>
                    </div>

                    <div className="w-full flex-1 flex flex-col justify-center px-4 box-border">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-6 italic">{recipientLabel}</p>
                        <div className="mb-4">
                          <h2 className="text-5xl font-black text-slate-950 uppercase border-b-4 border-slate-950 inline-block px-12 pb-6 leading-tight">
                            {participant.name.toUpperCase()}
                          </h2>
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-8">{idLabel} {participant.reg}</div>
                        <div className="max-w-2xl mx-auto"><p className="text-[15px] leading-[1.6] font-medium text-slate-600 italic">{description}</p></div>
                    </div>

                    <div className="w-full flex justify-between items-end gap-16 mt-8 mb-6 box-border">
                        <div className="text-center flex-1">
                          <div className="text-xl font-serif italic text-slate-950 mb-1">{facultyNameOverride}</div>
                          <div className="w-full h-[1px] bg-slate-950 mb-2"></div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-slate-600">{signatureRole}</div>
                        </div>
                        <div className="text-center flex-1">
                          <div className="text-xl font-bold text-slate-950 mb-1">{today}</div>
                          <div className="w-full h-[1px] bg-slate-950 mb-2"></div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-slate-600">{dateLabel}</div>
                        </div>
                    </div>

                    <div className="w-full flex justify-between items-center text-slate-400 uppercase tracking-widest mt-auto">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-[11px] font-black text-slate-950 leading-none">{footerLeft} {participant.serial}</span>
                          <a href="https://icreate-vitb.web.app" target="_blank" rel="noopener noreferrer" className="text-[8px] font-bold text-blue-600 lowercase tracking-wider hover:underline transition-all">icreate-vitb.web.app</a>
                        </div>
                        <span className="text-[8px] font-black">{footerRight}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Certificate;