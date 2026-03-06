import React, { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';
import { useFaceApi } from '../hooks/useFaceApi';
import { getAllCriminals } from '../api/criminals';
import { Camera, UploadCloud, Users, ShieldAlert, CheckCircle, ShieldCheck, RefreshCw, AlertTriangle, ScanFace, Loader2 } from 'lucide-react';

const DISTANCE_THRESHOLD = 0.45; // Lower distance means stricter matching (higher confidence required)

const Scanner = () => {
    const [mode, setMode] = useState('upload'); // 'upload' or 'camera'
    const [database, setDatabase] = useState([]);
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [scanning, setScanning] = useState(false);
    const [matchResult, setMatchResult] = useState(null);
    const [loadingDb, setLoadingDb] = useState(true);
    const [cameraError, setCameraError] = useState(null);

    const videoRef = useRef();
    const imageRef = useRef();
    const streamRef = useRef(null);

    const { isLoaded, getDescriptor, getMatchDistance } = useFaceApi();

    useEffect(() => {
        const fetchDb = async () => {
            try {
                const criminals = await getAllCriminals();
                setDatabase(criminals);
            } catch (err) {
                console.error('Error fetching database:', err);
            } finally {
                setLoadingDb(false);
            }
        };
        fetchDb();

        // Cleanup camera on unmount
        return () => stopCamera();
    }, []);

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
    };

    const switchMode = async (newMode) => {
        if (mode === newMode) return;

        setMode(newMode);
        resetScanner();
        stopCamera();
        setCameraError(null);

        if (newMode === 'camera') {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Camera access denied", err);
                setCameraError("Camera access denied. Please check permissions.");
            }
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMatchResult(null);
        }
    };

    const handleScan = async () => {
        if (!isLoaded || database.length === 0) return;

        const sourceElement = mode === 'upload' ? imageRef.current : videoRef.current;
        if (!sourceElement) return;

        if (mode === 'camera' && !streamRef.current) return;

        setScanning(true);
        setMatchResult(null);

        try {
            const descriptor = await getDescriptor(sourceElement);
            if (!descriptor) {
                setMatchResult({ found: false, message: 'No recognizable face found. Please face the camera/image clearly.' });
                setScanning(false);
                return;
            }

            findMatch(descriptor);
        } catch (err) {
            console.error(err);
            setMatchResult({ found: false, message: 'Error analyzing face.' });
        }
        setScanning(false);
    };

    const findMatch = (targetDescriptor) => {
        let bestMatch = { distance: Infinity, criminal: null };

        for (const criminal of database) {
            if (criminal.faceDescriptor) {
                const distance = getMatchDistance(targetDescriptor, criminal.faceDescriptor);
                if (distance < bestMatch.distance) {
                    bestMatch = { distance, criminal };
                }
            }
        }

        if (bestMatch.distance < DISTANCE_THRESHOLD) {
            setMatchResult({
                found: true,
                criminal: bestMatch.criminal,
                distance: bestMatch.distance,
                confidence: ((1 - bestMatch.distance) * 100).toFixed(1)
            });
        } else {
            setMatchResult({
                found: false,
                message: 'No match found in the database. Individual cleared.',
                closestDistance: bestMatch.distance !== Infinity ? bestMatch.distance : null
            });
        }
    };

    const resetScanner = () => {
        setImageFile(null);
        setPreviewUrl('');
        setMatchResult(null);
    };

    return (
        <div className="h-full flex flex-col">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
                        Biometric Scanner
                    </h2>
                    <p className="text-slate-400 mt-1 sm:mt-2 text-sm sm:text-base">Scan faces to find matches in the criminal database.</p>
                </div>
                <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-700/50 w-full sm:w-auto">
                    <button
                        onClick={() => switchMode('upload')}
                        className={`flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-md transition-colors flex justify-center ${mode === 'upload' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                        <div className="flex items-center gap-2"><UploadCloud className="w-4 h-4" /> Photo Upload</div>
                    </button>
                    <button
                        onClick={() => switchMode('camera')}
                        className={`flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-md transition-colors flex justify-center ${mode === 'camera' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                        <div className="flex items-center gap-2"><Camera className="w-4 h-4" /> Live Camera</div>
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
                {/* Viewfinder Area */}
                <div className="col-span-1 lg:col-span-8 bg-slate-800/20 border border-slate-700/50 rounded-2xl p-6 flex flex-col relative overflow-hidden backdrop-blur-sm shadow-xl">

                    {mode === 'upload' && (
                        <div className="flex-1 rounded-xl border-2 border-slate-700 border-dashed relative flex items-center justify-center overflow-hidden bg-slate-900/50 group">
                            {previewUrl ? (
                                <>
                                    <img
                                        ref={imageRef}
                                        src={previewUrl}
                                        crossOrigin="anonymous"
                                        alt="Target"
                                        className="max-h-full max-w-full object-contain z-10"
                                    />
                                    {/* Scanning overlay animation */}
                                    {scanning && (
                                        <div className="absolute inset-0 bg-blue-500/10 z-20 overflow-hidden pointer-events-none">
                                            <div className="w-full h-2 bg-blue-500/50 shadow-[0_0_20px_#3b82f6] animate-[scan_2s_ease-in-out_infinite]" />
                                        </div>
                                    )}
                                    <button
                                        onClick={resetScanner}
                                        className="absolute top-4 right-4 z-30 p-2 bg-slate-800/80 hover:bg-red-500/80 text-white rounded-full transition-colors border border-slate-600"
                                    >
                                        <RefreshCw className="w-5 h-5" />
                                    </button>
                                </>
                            ) : (
                                <div className="text-center p-8 z-10 w-full">
                                    <UploadCloud className="w-20 h-20 text-blue-500/50 mx-auto mb-6 group-hover:text-blue-400 transition-colors" />
                                    <h3 className="text-xl font-medium text-slate-200 mb-2">Upload Subject Photo</h3>
                                    <p className="text-slate-400 mb-6 max-w-sm mx-auto">Upload a clear front-facing photo to extract facial biometrics and search the criminal database.</p>

                                    <label className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-lg cursor-pointer transition-colors inline-block tracking-wider uppercase text-sm">
                                        Select File
                                        <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                    </label>
                                </div>
                            )}
                        </div>
                    )}

                    {mode === 'camera' && (
                        <div className="flex-1 rounded-xl border-2 border-slate-700 overflow-hidden relative flex flex-col items-center justify-center bg-black">
                            {cameraError ? (
                                <div className="text-center text-red-400 p-8">
                                    <AlertTriangle className="w-16 h-16 mx-auto mb-4 opacity-80" />
                                    <p className="font-medium">{cameraError}</p>
                                </div>
                            ) : (
                                <>
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        muted
                                        playsInline
                                        className="w-full h-full object-cover"
                                        onPlay={() => { /* Video started */ }}
                                    />
                                    {scanning && (
                                        <div className="absolute inset-0 bg-emerald-500/10 z-20 overflow-hidden pointer-events-none">
                                            <div className="w-full h-2 bg-emerald-500/60 shadow-[0_0_20px_#10b981] animate-[scan_2s_ease-in-out_infinite]" />
                                        </div>
                                    )}
                                    {/* Focus brackets overlay for aesthetics */}
                                    <div className="absolute inset-x-12 inset-y-12 border-2 border-white/20 z-10 pointer-events-none">
                                        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400/80 rounded-tl-lg" />
                                        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400/80 rounded-tr-lg" />
                                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400/80 rounded-bl-lg" />
                                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400/80 rounded-br-lg" />
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    <div className="mt-6 flex justify-center">
                        <button
                            onClick={handleScan}
                            disabled={scanning || !isLoaded || loadingDb || (mode === 'upload' && !previewUrl) || (mode === 'camera' && cameraError)}
                            className={`px-12 py-4 rounded-xl font-bold uppercase tracking-widest text-lg transition-all shadow-[0_0_20px_rgba(0,0,0,0.3)] flex items-center gap-3 relative overflow-hidden ${(scanning || !isLoaded || loadingDb || (mode === 'upload' && !previewUrl) || (mode === 'camera' && cameraError))
                                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-emerald-50 outline outline-2 outline-offset-2 outline-emerald-500/50'
                                }`}
                        >
                            {scanning ? (
                                <><Loader2 className="w-6 h-6 animate-spin" /> Analyzing...</>
                            ) : (
                                <><ScanFace className="w-6 h-6" /> {mode === 'camera' ? 'Capture & Match' : 'Run Biometric Match'}</>
                            )}
                        </button>
                    </div>
                </div>

                {/* Results Sidebar */}
                <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
                    <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6 shadow-xl relative overflow-hidden min-h-[400px]">
                        <h3 className="text-xl font-bold text-slate-200 mb-6 flex items-center gap-2 uppercase tracking-wide border-b border-slate-700/80 pb-3">
                            <ShieldAlert className="w-5 h-5 text-blue-400" /> Match Results
                        </h3>

                        {!matchResult ? (
                            <div className="flex flex-col items-center justify-center flex-1 h-64 text-slate-500 opacity-50">
                                <ScanFace className="w-16 h-16 mb-4" />
                                <p className="text-center text-sm font-mono">Awaiting scan data...<br />System ready.</p>
                            </div>
                        ) : matchResult.found ? (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex items-center gap-2 text-red-400 bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20 mb-6 uppercase tracking-widest text-sm font-bold animate-pulse">
                                    <AlertTriangle className="w-5 h-5" /> Positive Match Found
                                </div>

                                <div className="aspect-square w-48 mx-auto rounded-full overflow-hidden border-4 border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.3)] mb-6 relative">
                                    <img src={matchResult.criminal.photoUrl} alt="Match" className="w-full h-full object-cover" crossOrigin="anonymous" />
                                </div>

                                <div className="space-y-4 font-mono text-sm bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                    <div className="flex justify-between border-b border-slate-700/50 pb-2">
                                        <span className="text-slate-500">Match Confidence</span>
                                        <span className="text-emerald-400 font-bold">{matchResult.confidence}%</span>
                                    </div>
                                    <div className="flex justify-between border-b border-slate-700/50 pb-2">
                                        <span className="text-slate-500">Name/Alias</span>
                                        <span className="text-slate-200 font-bold">{matchResult.criminal.name}</span>
                                    </div>
                                    <div className="flex justify-between border-b border-slate-700/50 pb-2">
                                        <span className="text-slate-500">NIN.</span>
                                        <span className="text-slate-400">{matchResult.criminal.nin}</span>
                                    </div>
                                    <div className="flex justify-between pb-1">
                                        <span className="text-slate-500">Registry ID</span>
                                        <span className="text-slate-600 text-xs">{matchResult.criminal.id.substring(0, 8)}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="animate-in fade-in zoom-in duration-500 flex flex-col items-center justify-center h-64 text-emerald-500">
                                <ShieldCheck className="w-20 h-20 mb-4" />
                                <h4 className="text-xl font-bold mb-2">No Matches Found</h4>
                                <p className="text-center text-slate-400 text-sm max-w-[200px]">
                                    {matchResult.message}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6 text-sm text-slate-400 shadow-xl">
                        <h4 className="font-bold text-slate-300 mb-3 flex items-center gap-2">
                            <Users className="w-4 h-4" /> Database Status
                        </h4>
                        <div className="flex justify-between items-center bg-slate-900/50 p-3 rounded-lg border border-slate-700/30">
                            <span>Total Profiles Loaded:</span>
                            <span className="text-blue-400 font-bold">{database.length}</span>
                        </div>
                        {database.length === 0 && !loadingDb && (
                            <p className="mt-3 text-red-400 text-xs flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> Database is empty. Add criminals first.
                            </p>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Scanner;
