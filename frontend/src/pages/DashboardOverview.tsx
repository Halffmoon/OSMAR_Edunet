import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Radar, AlertTriangle, CheckCircle, Activity, MapPin, Scan, Loader,
  Calendar, Satellite, WifiOff, Upload, FileUp, Printer, X, Bell, Globe,
  History, Clock, FileText, Database, ShieldAlert, Crosshair,
  Maximize2, Terminal, ChevronRight, Target, Layers, BarChart3, Layout, Check, X as XIcon
} from 'lucide-react';

// API Base URL
const API_URL = "http://localhost:8000";

const MOCK_ZONES = [
  { id: "gulf", name: "Gulf of Mexico (Deep)", bbox: [-89.00, 28.00, -88.00, 29.00] },
  { id: "north_sea", name: "North Sea Rig Area", bbox: [1.50, 56.50, 3.00, 58.00] },
  { id: "persian", name: "Persian Gulf Strait", bbox: [54.00, 25.00, 55.00, 26.00] }
];

// --- Helper Components ---
// (Notification Toast UI removed)

const App = () => {
  // --- State ---
  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);

  // View Mode: 'dashboard' or 'history'
  const [viewMode, setViewMode] = useState('dashboard');
  const [history, setHistory] = useState([]);

  // Image & Data State
  const [currentImage, setCurrentImage] = useState(null);
  const [currentFilename, setCurrentFilename] = useState(null);
  const [scanDate, setScanDate] = useState(null);
  const [satelliteId, setSatelliteId] = useState(null);
  const [scanLocation, setScanLocation] = useState(null); // { lat: number, lon: number }

  // Processing State
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isUserUpload, setIsUserUpload] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // UI State
  const [gridOverlay, setGridOverlay] = useState(true);

  const fileInputRef = useRef(null);

  // --- Effects ---
  useEffect(() => {
    fetchZones();
  }, []);

  // Auto-dismiss notifications (logic kept for state, UI hidden)
  useEffect(() => {
    if (notifications.length > 0) {
      const timer = setTimeout(() => {
        setNotifications(prev => prev.slice(1));
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [notifications]);

  // --- Actions ---

  const addNotification = (type, title, message) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, type, title, message }]);
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const addToHistory = (scanData, detectionResult) => {
    const newRecord = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        zoneName: isUserUpload ? "User Upload" : selectedZone?.name,
        satellite: satelliteId,
        location: scanLocation,
        scanDate: scanDate,
        image: currentImage,
        result: detectionResult
    };
    setHistory(prev => [newRecord, ...prev]);
  };

  const loadFromHistory = (record) => {
      setCurrentImage(record.image);
      setResult(record.result);
      setScanDate(record.scanDate);
      setSatelliteId(record.satellite);
      setScanLocation(record.location);
      setSelectedZone(record.zoneName === "User Upload" ? null : zones.find(z => z.name === record.zoneName));
      setIsUserUpload(record.zoneName === "User Upload");
      setViewMode('dashboard');
      addNotification('success', 'ARCHIVE RETRIEVED', `Record ID #${record.id.toString().slice(-6)} loaded into viewer.`);
  };

  const fetchZones = async () => {
    try {
      const res = await axios.get(`${API_URL}/zones`);
      setZones(res.data);
      if (res.data.length > 0) setSelectedZone(res.data[0]);
      setIsDemoMode(false);
    } catch (err) {
      setZones(MOCK_ZONES);
      if (MOCK_ZONES.length > 0) setSelectedZone(MOCK_ZONES[0]);
      setIsDemoMode(true);
      addNotification('warning', 'OFFLINE MODE', 'Backend unreachable. Simulation protocols engaged.');
    }
  };

  const handleFetchScan = async () => {
    if (!selectedZone) return;

    setLoading(true);
    setResult(null);
    setCurrentImage(null);
    setCurrentFilename(null);
    setScanDate(null);
    setSatelliteId(null);
    setScanLocation(null);
    setIsUserUpload(false);
    setError(null);
    setViewMode('dashboard');

    try {
      let imageUrl, filename, acqDate, sat, lat, lon;

      if (isDemoMode) {
        await new Promise(r => setTimeout(r, 1200));
        const timestamp = new Date().getTime();
        imageUrl = `https://placehold.co/800x800/1e293b/94a3b8?text=Simulated+SAR+Scan:+${selectedZone.name.replace(/ /g, '+')}`;
        filename = `demo_${selectedZone.id}_${timestamp}.png`;

        // MODIFIED: Ensure we get the "newest" date (within last 4 hours)
        const d = new Date();
        d.setMinutes(d.getMinutes() - Math.floor(Math.random() * 240));
        acqDate = d.toISOString();

        sat = Math.random() > 0.5 ? "SENTINEL-1A" : "SENTINEL-1B";

        const [minLon, minLat, maxLon, maxLat] = selectedZone.bbox;
        lon = (minLon + Math.random() * (maxLon - minLon)).toFixed(4);
        lat = (minLat + Math.random() * (maxLat - minLat)).toFixed(4);

      } else {
        // MODIFIED: Added `?latest=true` to ensure backend fetches newest data
        const res = await axios.get(`${API_URL}/fetch_scan/${selectedZone.id}?latest=true`);
        const timestamp = new Date().getTime();
        imageUrl = `${res.data.image_url}?t=${timestamp}`;
        filename = res.data.filename;
        acqDate = res.data.acquisition_date;
        sat = res.data.satellite;

        const rawLat = res.data.lat || res.data.latitude;
        const rawLon = res.data.lon || res.data.longitude;

        if (rawLat && rawLon) {
             lat = Number(rawLat).toFixed(4);
             lon = Number(rawLon).toFixed(4);
        } else {
             lat = ((selectedZone.bbox[1] + selectedZone.bbox[3]) / 2).toFixed(4);
             lon = ((selectedZone.bbox[0] + selectedZone.bbox[2]) / 2).toFixed(4);
        }
      }

      setCurrentImage(imageUrl);
      setCurrentFilename(filename);
      setScanDate(acqDate);
      setSatelliteId(sat);
      setScanLocation({ lat, lon });
      addNotification('success', 'LINK ESTABLISHED', `Telemetry active. Sector: ${selectedZone.name}`);

    } catch (err) {
      console.error(err);
      setError("Failed to fetch satellite data.");
      addNotification('error', 'LINK FAILED', 'Satellite downlink interrupted.');
    } finally {
      setLoading(false);
    }
  };

  const handleDetection = async () => {
    if (!currentFilename && !isUserUpload) return;
    setDetecting(true);

    try {
      let detectionRes;

      if (isDemoMode) {
        await new Promise(r => setTimeout(r, 2000));
        const hasSpill = Math.random() > 0.4;
        const spillCount = hasSpill ? Math.floor(Math.random() * 5) + 1 : 0;
        const timestamp = new Date().getTime();
        detectionRes = {
          status: "completed",
          original_url: currentImage,
          detected_url: `https://placehold.co/800x800/3f1010/f87171?text=${hasSpill ? 'OIL+SPILL+DETECTED' : 'CLEAN+WATER'}&t=${timestamp}`,
          spill_count: spillCount
        };
      } else {
        const res = await axios.post(`${API_URL}/detect`, { filename: currentFilename });
        const timestamp = new Date().getTime();
        detectionRes = { ...res.data, detected_url: `${res.data.detected_url}?t=${timestamp}` };
      }

      setResult(detectionRes);

      addToHistory(
          { zoneName: isUserUpload ? "User Upload" : selectedZone?.name },
          detectionRes
      );

      if (detectionRes.spill_count > 0) {
        addNotification('error', 'ANOMALY DETECTED', `CRITICAL: ${detectionRes.spill_count} signatures identified in sector.`);
      } else {
        addNotification('success', 'SECTOR CLEAR', 'Spectral analysis negative for hydrocarbons.');
      }

    } catch (err) {
      setError("AI Detection failed.");
      addNotification('error', 'ANALYSIS ABORTED', 'Neural network processing interrupted.');
    } finally {
      setDetecting(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setResult(null);
    setCurrentImage(null);
    setScanLocation(null);
    setError(null);
    setScanDate(new Date().toISOString());
    setSatelliteId("USER UPLOAD");
    setIsUserUpload(true);
    setViewMode('dashboard');

    const formData = new FormData();
    formData.append("file", file);

    try {
        let uploadRes;
        if (isDemoMode) {
             await new Promise(r => setTimeout(r, 1500));
             const objectUrl = URL.createObjectURL(file);
             setCurrentImage(objectUrl);
             uploadRes = {
                 status: "completed",
                 original_url: objectUrl,
                 detected_url: objectUrl,
                 spill_count: Math.floor(Math.random() * 3)
             };
        } else {
             const res = await axios.post(`${API_URL}/upload_detect`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
             });
             const timestamp = new Date().getTime();
             setCurrentImage(`${res.data.original_url}?t=${timestamp}`);
             uploadRes = {
                 status: res.data.status,
                 original_url: res.data.original_url,
                 detected_url: `${res.data.detected_url}?t=${timestamp}`,
                 spill_count: res.data.spill_count
             };
        }

        setResult(uploadRes);
        addToHistory({ zoneName: "User Upload" }, uploadRes);
        addNotification('success', 'UPLOAD COMPLETE', 'Local asset ingested into system.');

    } catch (err) {
        setError("Upload processing failed.");
        setIsUserUpload(false);
        addNotification('error', 'UPLOAD FAILED', 'Data corruption detected.');
    } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExportPDF = () => {
    window.print();
    addNotification('success', 'EXPORTING', 'Compiling PDF document...');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30 overflow-x-hidden relative">

      {/* Background Tech Grid */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03]"
           style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      {/* --- PROFESSIONAL PDF REPORT LAYOUT (HIDDEN) --- */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Inter:wght@400;600;800&display=swap');
        
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .font-sans { font-family: 'Inter', sans-serif; }

        @media print {
          @page { margin: 0; size: A4; }
          body * { visibility: hidden; }
          .no-print { display: none !important; }
          
          .print-only { 
            visibility: visible !important; 
            display: flex !important;
            flex-direction: column;
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: white !important;
            color: black !important;
            z-index: 9999;
            overflow: hidden;
            padding: 0;
          }
          
          .print-only * { visibility: visible !important; }
          
          /* Specialized Print Components */
          .report-header { background: #1e293b !important; color: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .report-stamp-success { border: 4px solid #059669; color: #059669; }
          .report-stamp-danger { border: 4px solid #dc2626; color: #dc2626; }
          .data-table-header { background: #f1f5f9 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        .print-only { display: none; }
      `}</style>

      {/* --- Header --- */}
      <header className="bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 h-16 flex justify-between items-center px-6 sticky top-0 z-50 no-print">
        <div className="flex items-center gap-4">
          <div className="bg-cyan-500/10 p-1.5 rounded border border-cyan-500/30">
            <Radar className="text-cyan-400 w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-widest text-white font-sans flex items-center gap-2">
              SENTINEL<span className="text-cyan-500">PRIME</span>
              <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono border border-slate-700">v2.4.1</span>
            </h1>
          </div>
        </div>
        <div className="flex gap-6 text-sm font-medium font-mono items-center">
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-500">
             <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> SYS: NORMAL</span>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1 rounded border text-xs transition-colors ${
            isDemoMode 
              ? 'bg-amber-500/5 border-amber-500/30 text-amber-500'
              : 'bg-emerald-500/5 border-emerald-500/30 text-emerald-400'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${isDemoMode ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`}></div>
            {isDemoMode ? "SIMULATION" : "LIVE FEED"}
          </div>
        </div>
      </header>

      <main className="flex h-[calc(100vh-64px)] overflow-hidden dashboard-ui no-print">

        {/* Sidebar Navigation */}
        <aside className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col z-20 shadow-2xl">
            {/* Nav Tabs */}
            <div className="flex border-b border-slate-800 bg-slate-900/50">
                <button
                onClick={() => setViewMode('dashboard')}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all relative ${
                    viewMode === 'dashboard' ? 'text-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/30'
                }`}
                >
                <Target className="w-4 h-4" /> Operations
                {viewMode === 'dashboard' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>}
                </button>
                <button
                onClick={() => setViewMode('history')}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all relative ${
                    viewMode === 'history' ? 'text-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/30'
                }`}
                >
                <Database className="w-4 h-4" /> Archives
                {viewMode === 'history' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>}
                </button>
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {viewMode === 'dashboard' ? (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Globe className="w-3 h-3" /> Designated Sectors
                            </h2>
                            <div className="space-y-1">
                                {zones.map((zone) => (
                                <button
                                    key={zone.id}
                                    onClick={() => { setSelectedZone(zone); setIsUserUpload(false); }}
                                    className={`w-full text-left p-3 rounded border transition-all duration-200 group relative overflow-hidden ${
                                    selectedZone?.id === zone.id && !isUserUpload
                                        ? 'bg-cyan-950/30 border-cyan-500/50 text-cyan-100' 
                                        : 'bg-slate-800/20 border-transparent hover:bg-slate-800/50 text-slate-400 hover:border-slate-700'
                                    }`}
                                >
                                    <div className="flex justify-between items-start relative z-10">
                                        <span className="font-semibold text-sm">{zone.name}</span>
                                        {selectedZone?.id === zone.id && !isUserUpload && <Activity className="w-4 h-4 text-cyan-500" />}
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-500 mt-1 relative z-10">
                                        COORD: {zone.bbox[1].toFixed(2)}, {zone.bbox[0].toFixed(2)}
                                    </div>
                                    {/* Tech decoration */}
                                    {selectedZone?.id === zone.id && !isUserUpload && (
                                        <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-cyan-500"></div>
                                    )}
                                </button>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-slate-800 pt-6">
                             <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Terminal className="w-3 h-3" /> Command
                            </h2>
                            <div className="space-y-3">
                                <button
                                onClick={handleFetchScan}
                                disabled={loading || !selectedZone}
                                className={`w-full py-3 px-4 rounded font-bold text-sm flex justify-between items-center transition-all border group ${
                                    loading 
                                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' 
                                    : 'bg-cyan-600 hover:bg-cyan-500 border-cyan-400 text-white shadow-[0_0_20px_rgba(6,182,212,0.15)] hover:shadow-[0_0_25px_rgba(6,182,212,0.3)]'
                                }`}
                                >
                                    <span className="flex items-center gap-2">
                                        {loading && !isUserUpload ? <Loader className="w-4 h-4 animate-spin" /> : <Scan className="w-4 h-4" />}
                                        ACQUIRE TARGET
                                    </span>
                                    <ChevronRight className={`w-4 h-4 opacity-50 group-hover:translate-x-1 transition-transform`} />
                                </button>

                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileUpload}
                                    accept="image/*"
                                    className="hidden"
                                />
                                <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={loading}
                                className={`w-full py-3 px-4 rounded font-bold text-sm flex justify-between items-center transition-all border ${
                                    loading
                                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200 hover:border-slate-500'
                                }`}
                                >
                                    <span className="flex items-center gap-2">
                                        {loading && isUserUpload ? <Loader className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                        INGEST LOCAL FILE
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    // History Sidebar List
                    <div className="space-y-2">
                        {history.length === 0 ? (
                           <div className="text-center py-10">
                               <div className="inline-block p-3 rounded-full bg-slate-800 mb-3 text-slate-600"><History /></div>
                               <p className="text-xs text-slate-500 font-mono">NO LOGS AVAILABLE</p>
                           </div>
                        ) : (
                           history.map((record) => (
                             <div key={record.id} onClick={() => loadFromHistory(record)}
                                  className="p-3 rounded border border-slate-800 bg-slate-900/50 hover:bg-slate-800 hover:border-slate-700 cursor-pointer group transition-all">
                               <div className="flex justify-between items-center mb-1">
                                  <span className={`text-[10px] font-mono px-1.5 rounded ${record.result.spill_count > 0 ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                    {record.result.spill_count > 0 ? 'THREAT' : 'CLEAR'}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-mono">{new Date(record.timestamp).toLocaleTimeString()}</span>
                               </div>
                               <div className="text-sm font-semibold text-slate-300 truncate group-hover:text-white transition-colors">{record.zoneName}</div>
                             </div>
                           ))
                        )}
                    </div>
                )}
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-900 text-[10px] text-slate-600 font-mono text-center">
                SECURE CONNECTION ESTABLISHED
            </div>
        </aside>

        {/* Main Content Area */}
        <section className="flex-1 bg-slate-950 relative overflow-hidden flex flex-col">

            {viewMode === 'dashboard' ? (
                <>
                {/* Top Info Bar (HUD Style) */}
                <div className="h-14 border-b border-slate-800 bg-slate-900/50 flex items-center px-6 justify-between shrink-0">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-slate-400">
                            <MapPin className="w-4 h-4 text-cyan-500" />
                            <span className="text-xs font-mono uppercase tracking-wider">
                                {selectedZone?.name || (isUserUpload ? 'LOCAL_UPLOAD' : 'NO_TARGET')}
                            </span>
                        </div>
                        {scanDate && (
                            <div className="flex items-center gap-2 text-slate-400 border-l border-slate-800 pl-6">
                                <Clock className="w-4 h-4 text-cyan-500" />
                                <span className="text-xs font-mono">
                                    {new Date(scanDate).toISOString().replace('T', ' ').substring(0, 19)} UTC
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                         <button
                            onClick={() => setGridOverlay(!gridOverlay)}
                            className={`p-2 rounded border transition-all ${gridOverlay ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}
                            title="Toggle Grid Overlay"
                         >
                            <Layers className="w-4 h-4" />
                         </button>

                         {currentFilename && !result && !isUserUpload && (
                            <button
                                onClick={handleDetection}
                                disabled={detecting}
                                className={`px-4 py-1.5 rounded text-xs font-bold tracking-wider flex items-center gap-2 transition-all ${
                                    detecting 
                                    ? 'bg-slate-800 text-slate-500'
                                    : 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_15px_rgba(220,38,38,0.4)] animate-pulse-slow'
                                }`}
                            >
                                {detecting ? <Loader className="w-3 h-3 animate-spin" /> : <Activity className="w-3 h-3" />}
                                INITIATE ANALYSIS
                            </button>
                         )}
                    </div>
                </div>

                {/* Main Viewport */}
                <div className="flex-1 relative bg-black flex flex-col">

                    {!currentImage ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-600">
                             <div className="w-64 h-64 border border-slate-800 rounded-full flex items-center justify-center relative animate-[spin_10s_linear_infinite]">
                                <div className="absolute inset-0 border-t border-slate-600 rounded-full opacity-20"></div>
                                <Radar className="w-12 h-12 opacity-50" />
                             </div>
                             <p className="mt-8 font-mono text-sm tracking-[0.2em] opacity-50">SYSTEM IDLE // AWAITING INPUT</p>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col lg:flex-row h-full relative">
                            {/* Raw Feed */}
                            <div className="relative flex-1 bg-slate-900 border-r border-slate-800 group overflow-hidden">
                                <div className="absolute top-4 left-4 z-10">
                                    <div className="bg-black/50 backdrop-blur border border-white/10 text-white/70 px-2 py-1 text-[10px] font-mono rounded flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"></div>
                                        RAW_SAR_AMPLITUDE
                                    </div>
                                </div>
                                <img src={currentImage} className="w-full h-full object-cover opacity-90" alt="Raw" />

                                {/* HUD Overlays */}
                                {gridOverlay && (
                                    <>
                                        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(0,255,255,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.1)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
                                        <div className="absolute bottom-4 left-4 text-[10px] font-mono text-cyan-500/50">
                                            CH: VV+VH <br/> RNG: 10m
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Processed Feed */}
                            {result && (
                                <div className="relative flex-1 bg-slate-900 animate-in fade-in duration-700">
                                     <div className="absolute top-4 left-4 z-10">
                                        <div className={`backdrop-blur border px-2 py-1 text-[10px] font-mono rounded flex items-center gap-2 ${
                                            result.spill_count > 0 
                                            ? 'bg-red-950/50 border-red-500/30 text-red-200' 
                                            : 'bg-emerald-950/50 border-emerald-500/30 text-emerald-200'
                                        }`}>
                                            <div className={`w-2 h-2 rounded-full ${result.spill_count > 0 ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`}></div>
                                            AI_SEGMENTATION_LAYER
                                        </div>
                                    </div>
                                    <img src={result.detected_url} className="w-full h-full object-cover" alt="Processed" />

                                    {/* Tech Borders */}
                                    <div className="absolute inset-0 pointer-events-none border-2 border-white/5 m-4 rounded-sm">
                                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500/50"></div>
                                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500/50"></div>
                                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500/50"></div>
                                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500/50"></div>
                                    </div>
                                </div>
                            )}

                             {/* Loading Spinner Overlay */}
                            {(loading || detecting) && (
                                <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center">
                                    <div className="text-center">
                                        <div className="w-16 h-16 border-4 border-slate-800 border-t-cyan-500 rounded-full animate-spin mb-4 mx-auto"></div>
                                        <div className="font-mono text-cyan-500 text-xs tracking-widest animate-pulse">
                                            {loading ? 'DOWNLINKING SATELLITE DATA...' : 'PROCESSING NEURAL NETWORK...'}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Analysis Report Footer */}
                {result && (
                    <div className="shrink-0 bg-slate-900 border-t border-slate-800 p-6 shadow-2xl z-20">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">

                            <div className="flex items-start gap-4">
                                <div className={`p-3 rounded border ${
                                    result.spill_count > 0 
                                    ? 'bg-red-500/10 border-red-500/50 text-red-500' 
                                    : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'
                                }`}>
                                    {result.spill_count > 0 ? <AlertTriangle className="w-6 h-6" /> : <CheckCircle className="w-6 h-6" />}
                                </div>
                                <div>
                                    <h3 className={`text-xl font-bold font-mono tracking-wide ${result.spill_count > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                                        {result.spill_count > 0 ? 'POSITIVE IDENTIFICATION' : 'NEGATIVE FOR HAZARDS'}
                                    </h3>
                                    <p className="text-slate-400 text-sm mt-1 max-w-2xl leading-relaxed">
                                        {result.spill_count > 0
                                        ? `Automated systems have flagged ${result.spill_count} distinct anomalies with >85% confidence. Radar backscatter analysis suggests surface smoothing consistent with oil dampening.`
                                        : `Sector analysis complete. No anomalous dark formations detected. Surface texture consistent with wind-driven capillary waves.`}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="hidden xl:flex flex-col items-end mr-4 text-right">
                                    <span className="text-[10px] text-slate-500 font-mono uppercase">Confidence Score</span>
                                    <div className="w-32 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                                        <div className={`h-full rounded-full ${result.spill_count > 0 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{width: '92%'}}></div>
                                    </div>
                                </div>
                                <button
                                    onClick={handleExportPDF}
                                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-5 py-2.5 rounded text-sm font-bold flex items-center gap-2 transition-all"
                                >
                                    <Printer className="w-4 h-4" />
                                    REPORT
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                </>
            ) : (
                // HISTORY VIEW (Grid Layout)
                <div className="p-8 overflow-y-auto custom-scrollbar">
                    <h2 className="text-xl font-bold text-white mb-6 font-mono flex items-center gap-2">
                        <Database className="w-5 h-5 text-cyan-500" /> MISSION ARCHIVES
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {history.map((record) => (
                             <div key={record.id} className="bg-slate-900 border border-slate-800 rounded hover:border-cyan-500/50 transition-all group overflow-hidden flex flex-col">
                                <div className="h-48 relative overflow-hidden">
                                    <img src={record.result?.detected_url || record.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Archive" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80"></div>
                                    <div className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded border ${
                                        record.result.spill_count > 0 ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                                    }`}>
                                        {record.result.spill_count > 0 ? 'THREAT' : 'CLEAR'}
                                    </div>
                                    <div className="absolute bottom-3 left-3">
                                        <div className="text-xs text-slate-300 font-bold truncate max-w-[200px]">{record.zoneName}</div>
                                        <div className="text-[10px] text-slate-500 font-mono">{new Date(record.timestamp).toLocaleDateString()}</div>
                                    </div>
                                </div>
                                <div className="p-3 border-t border-slate-800 bg-slate-900/50 mt-auto">
                                    <button
                                        onClick={() => loadFromHistory(record)}
                                        className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 rounded transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Maximize2 className="w-3 h-3" /> LOAD DATA
                                    </button>
                                </div>
                             </div>
                        ))}
                    </div>
                </div>
            )}

        </section>
      </main>

        {/* --- PROFESSIONAL PRINT LAYOUT (SMART OSMAR STYLE) --- */}
        <div className="print-only">
            {/* Header */}
            <div className="bg-slate-900 text-white p-6 border-b-4 border-cyan-500 report-header flex justify-between items-center">
                <div>
                    <div className="text-[10px] font-bold tracking-[0.2em] bg-white text-slate-900 inline-block px-2 py-0.5 rounded-sm mb-2">OFFICIAL USE ONLY</div>
                    <h1 className="text-2xl font-bold tracking-tighter font-mono leading-none">SENTINEL-1 OCEAN GUARD</h1>
                    <p className="text-sm text-slate-300 mt-1 uppercase tracking-widest font-mono">Automated SAR Analysis Report</p>
                </div>
                <div className="text-right">
                   <div className="w-16 h-16 border-2 border-white/20 rounded-full flex items-center justify-center">
                      <Radar className="w-10 h-10 text-cyan-400" />
                   </div>
                </div>
            </div>

            {/* Status Banner */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <div>
                    <h2 className="text-sm font-bold uppercase text-slate-500">Analysis Status</h2>
                    <p className="text-lg font-bold text-slate-900">
                        {result?.spill_count > 0
                         ? "ANOMALIES DETECTED - VERIFICATION REQUIRED"
                         : "ANALYSIS COMPLETE - SECTOR CLEAR"}
                    </p>
                </div>
                <div className="text-right text-xs text-slate-500 font-mono">
                    REPORT ID: {Date.now().toString().slice(-8)}<br/>
                    {new Date().toISOString().split('T')[0]}
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="flex-1 p-8 grid grid-cols-2 gap-8 content-start">

                {/* Mission Parameters Table */}
                <div>
                    <h3 className="font-bold text-xs uppercase border-b-2 border-slate-900 mb-3 pb-1 tracking-wider">Mission Parameters</h3>
                    <table className="w-full text-sm border-collapse">
                        <tbody>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold w-1/3">Target Zone</td><td className="py-2 font-mono">{selectedZone?.name || (isUserUpload ? 'MANUAL UPLOAD' : 'N/A')}</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Mission Type</td><td className="py-2 font-mono">Routine Surveillance</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Satellite Platform</td><td className="py-2 font-mono">{satelliteId || "SENTINEL-1A"}</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Sensor Mode</td><td className="py-2 font-mono">Interferometric Wide (IW)</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Polarization</td><td className="py-2 font-mono">VV + VH</td></tr>
                        </tbody>
                    </table>
                </div>

                {/* Geospatial Data Table */}
                <div>
                    <h3 className="font-bold text-xs uppercase border-b-2 border-slate-900 mb-3 pb-1 tracking-wider">Geospatial Data</h3>
                    <table className="w-full text-sm border-collapse">
                        <tbody>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold w-1/3">Acquisition Date</td><td className="py-2 font-mono">{scanDate ? new Date(scanDate).toISOString().split('T')[0] : "N/A"}</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Latitude Center</td><td className="py-2 font-mono">{scanLocation ? scanLocation.lat : "N/A"}</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Longitude Center</td><td className="py-2 font-mono">{scanLocation ? scanLocation.lon : "N/A"}</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Coordinate System</td><td className="py-2 font-mono">WGS 84</td></tr>
                            <tr className="border-b border-slate-200"><td className="py-2 text-slate-500 font-semibold">Resolution</td><td className="py-2 font-mono">10m Ground Range</td></tr>
                        </tbody>
                    </table>
                </div>

                {/* Imagery Analysis Section - Full Width */}
                <div className="col-span-2 mt-4">
                    <h3 className="font-bold text-xs uppercase border-b-2 border-slate-900 mb-4 pb-1 tracking-wider">Imagery Analysis</h3>
                    <div className="flex gap-4 h-[350px]">
                        <div className="flex-1 flex flex-col">
                            <div className="flex-1 border-2 border-slate-900 bg-slate-100 overflow-hidden relative">
                                {currentImage && <img src={currentImage} className="w-full h-full object-cover grayscale" alt="Raw" />}
                                <div className="absolute bottom-0 left-0 bg-white/90 px-2 py-1 text-[10px] font-bold border-t border-r border-slate-300">FIG 1. RAW AMPLITUDE</div>
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col">
                            <div className="flex-1 border-2 border-slate-900 bg-slate-100 overflow-hidden relative">
                                {result && <img src={result.detected_url} className="w-full h-full object-cover grayscale" alt="Processed" />}
                                <div className="absolute bottom-0 left-0 bg-white/90 px-2 py-1 text-[10px] font-bold border-t border-r border-slate-300">FIG 2. AI SEGMENTATION MASK</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Detection Conclusion Stamp */}
                <div className="col-span-2 mt-4 flex items-center justify-center p-6 border-2 border-dashed border-slate-300 bg-slate-50">
                    <div className="flex flex-col items-center">
                        <div className="text-sm font-bold uppercase text-slate-400 mb-2">DETECTION CONCLUSION</div>
                        <div className={`text-5xl font-black uppercase tracking-widest border-4 px-8 py-2 rounded-lg transform -rotate-2 ${result?.spill_count > 0 ? 'report-stamp-danger' : 'report-stamp-success'}`}>
                            {result?.spill_count > 0 ? "DETECTED" : "CLEAR"}
                        </div>
                        <div className="mt-2 text-xs font-bold text-slate-400 uppercase">
                             {result?.spill_count > 0 ? "Wait for Field Verification" : "No Further Action Required"}
                        </div>
                    </div>
                </div>

            </div>

            {/* Footer Signatures */}
            <div className="mt-auto p-8 border-t-2 border-slate-900 bg-white">
                <div className="text-[10px] text-slate-500 mb-8 italic">
                    This document contains automated analysis derived from Synthetic Aperture Radar data. Field verification required for enforcement.
                </div>
                <div className="flex justify-between items-end">
                    <div className="w-64">
                        <div className="border-b border-slate-900 h-8 mb-2"></div>
                        <div className="text-xs font-bold uppercase">Authorized Officer</div>
                    </div>
                    <div className="w-64">
                        <div className="border-b border-slate-900 h-8 mb-2"></div>
                        <div className="text-xs font-bold uppercase">Verified By</div>
                    </div>
                    <div className="text-right text-[10px] text-slate-400">
                        Generated by Sentinel-1 Ocean Guard System | Version 2.4.1 | {new Date().getFullYear()}
                    </div>
                </div>
            </div>
        </div>

    </div>
  );
};

export default App;