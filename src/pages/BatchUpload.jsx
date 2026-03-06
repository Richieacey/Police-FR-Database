import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import { useFaceApi } from '../hooks/useFaceApi';
import { addCriminal, uploadCriminalPhoto } from '../api/criminals';
import { UploadCloud, Users, CheckCircle2, AlertCircle, Loader2, PlayCircle, FolderUp } from 'lucide-react';

const BatchUpload = () => {
    const [csvFile, setCsvFile] = useState(null);
    const [imageFiles, setImageFiles] = useState([]);
    const [parsedData, setParsedData] = useState([]);
    const [matches, setMatches] = useState([]);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [results, setResults] = useState({ success: 0, failed: 0 });
    const [statusMessage, setStatusMessage] = useState('');

    // Hidden image element for Face API to extract descriptors
    const hiddenImageRef = useRef(null);
    const { isLoaded, getDescriptor } = useFaceApi();

    const handleCsvUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setCsvFile(file);
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    setParsedData(results.data);
                    matchFiles(results.data, imageFiles);
                },
                error: (error) => {
                    console.error("CSV Parse Error:", error);
                    setStatusMessage(`Error parsing CSV: ${error.message}`);
                }
            });
        }
    };

    const handleImageFolderUpload = (e) => {
        const files = Array.from(e.target.files);
        setImageFiles(files);
        matchFiles(parsedData, files);
    };

    const matchFiles = (csvRows, imgs) => {
        if (!csvRows.length || !imgs.length) return;

        const matchedList = csvRows.map(row => {
            if (!row.nin || !row.name) return { ...row, status: 'invalid', message: 'Missing required NIN/Name' };

            // Look for an image where the filename (without extension) matches the NIN
            const matchedImage = imgs.find(img => {
                const nameWithoutExt = img.name.split('.').slice(0, -1).join('.');
                return nameWithoutExt === String(row.nin).trim();
            });

            if (matchedImage) {
                return { ...row, imageFile: matchedImage, status: 'ready', preview: URL.createObjectURL(matchedImage) };
            } else {
                return { ...row, status: 'missing_image', message: `No image named ${row.nin}.jpg found` };
            }
        });

        setMatches(matchedList);
    };

    const loadImageData = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                if (hiddenImageRef.current) {
                    hiddenImageRef.current.src = e.target.result;
                    hiddenImageRef.current.onload = () => resolve();
                    hiddenImageRef.current.onerror = reject;
                }
            };
            reader.readAsDataURL(file);
        });
    };

    const processBatch = async () => {
        if (!isLoaded) {
            setStatusMessage('Models are still loading...');
            return;
        }

        const readyToProcess = matches.filter(m => m.status === 'ready' || m.status === 'success' || m.status === 'error');
        const pendingToProcess = matches.filter(m => m.status === 'ready');

        if (pendingToProcess.length === 0) {
            setStatusMessage('No valid profiles ready to process.');
            return;
        }

        setProcessing(true);
        setStatusMessage('Starting batch process...');
        setProgress(0);
        let successCount = results.success;
        let failCount = results.failed;

        for (let i = 0; i < matches.length; i++) {
            const criminal = matches[i];

            if (criminal.status !== 'ready') continue;

            const updateMatchStatus = (index, newStatus, errorMsg = '') => {
                setMatches(prev => {
                    const newMatches = [...prev];
                    newMatches[index] = { ...newMatches[index], status: newStatus, errorMsg };
                    return newMatches;
                });
            };

            try {
                updateMatchStatus(i, 'processing');

                // 1. Load image into hidden img tag for Face-API
                await loadImageData(criminal.imageFile);

                // 2. Extract Descriptor
                const descriptor = await getDescriptor(hiddenImageRef.current);
                if (!descriptor) {
                    throw new Error('No face detected in image.');
                }

                // 3. Upload Photo to Supabase
                const photoUrl = await uploadCriminalPhoto(criminal.imageFile, criminal.nin);

                // 4. Save to Firebase RTDB
                const criminalData = {
                    nin: String(criminal.nin).trim(),
                    name: String(criminal.name).trim(),
                    dateOfLastArrest: criminal.dateOfLastArrest || '',
                    photoUrl,
                    faceDescriptor: descriptor
                };

                await addCriminal(criminalData);

                successCount++;
                updateMatchStatus(i, 'success');
            } catch (error) {
                console.error(`Error processing ${criminal.nin}:`, error);
                failCount++;
                updateMatchStatus(i, 'error', error.message);
            }

            setResults({ success: successCount, failed: failCount });

            // Calculate progress based on total ready items originally
            const processedCount = successCount + failCount;
            setProgress(Math.round((processedCount / pendingToProcess.length) * 100));
        }

        setProcessing(false);
        setStatusMessage('Batch processing complete.');
    };

    return (
        <div className="max-w-6xl mx-auto h-full flex flex-col">
            {/* Hidden image for face-api processing */}
            <img ref={hiddenImageRef} alt="hidden" className="hidden" crossOrigin="anonymous" />

            <header className="mb-4 sm:mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
                    Mass Registration
                </h2>
                <p className="text-slate-400 mt-1 sm:mt-2 text-sm sm:text-base">Bulk upload criminal profiles using a CSV spreadsheet and matching images.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 lg:overflow-hidden pb-8 lg:pb-0">
                {/* Left Sidebar: Controls */}
                <div className="col-span-1 flex flex-col gap-6 lg:overflow-y-auto pr-0 lg:pr-2 pb-4 lg:pb-8">

                    {/* Step 1: CSV */}
                    <div className="bg-slate-800/40 border border-slate-700/50 p-6 rounded-2xl shadow-lg">
                        <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-sm">1</span>
                            Upload Spreadsheet
                        </h3>
                        <p className="text-sm text-slate-400 mb-4">Upload a CSV file with headers: <code className="text-pink-400 bg-pink-400/10 px-1 rounded">nin</code>, <code className="text-pink-400 bg-pink-400/10 px-1 rounded">name</code>, <code className="text-pink-400 bg-pink-400/10 px-1 rounded">dateOfLastArrest</code> (optional).</p>

                        <label className={`w-full flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${csvFile ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-slate-600 bg-slate-900/50 hover:border-blue-500/50 hover:bg-slate-800/80'}`}>
                            {csvFile ? (
                                <div className="text-center text-emerald-400">
                                    <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
                                    <span className="font-medium">{csvFile.name}</span>
                                    <p className="text-xs mt-1 opacity-80">{parsedData.length} records found</p>
                                </div>
                            ) : (
                                <div className="text-center text-slate-400">
                                    <UploadCloud className="w-8 h-8 mx-auto mb-2" />
                                    <span className="font-medium text-sm">Select CSV File</span>
                                </div>
                            )}
                            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" disabled={processing} />
                        </label>
                    </div>

                    {/* Step 2: Images */}
                    <div className="bg-slate-800/40 border border-slate-700/50 p-6 rounded-2xl shadow-lg">
                        <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-sm">2</span>
                            Upload Images
                        </h3>
                        <p className="text-sm text-slate-400 mb-4">Select all images. They must be named precisely as the NIN (e.g., <code className="text-pink-400 bg-pink-400/10 px-1 rounded">123456.jpg</code>).</p>

                        <label className={`w-full flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${imageFiles.length > 0 ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-slate-600 bg-slate-900/50 hover:border-blue-500/50 hover:bg-slate-800/80'}`}>
                            {imageFiles.length > 0 ? (
                                <div className="text-center text-emerald-400">
                                    <FolderUp className="w-8 h-8 mx-auto mb-2" />
                                    <span className="font-medium">{imageFiles.length} Images Selected</span>
                                </div>
                            ) : (
                                <div className="text-center text-slate-400">
                                    <FolderUp className="w-8 h-8 mx-auto mb-2" />
                                    <span className="font-medium text-sm">Select Multiple Images</span>
                                </div>
                            )}
                            <input type="file" accept="image/*" multiple onChange={handleImageFolderUpload} className="hidden" disabled={processing} />
                        </label>
                    </div>

                    {/* Step 3: Process */}
                    <div className="bg-slate-800/40 border border-slate-700/50 p-6 rounded-2xl shadow-lg mt-auto">
                        <div className="mb-4">
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-300 font-medium">Progress</span>
                                <span className="text-blue-400 font-bold">{progress}%</span>
                            </div>
                            <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-700">
                                <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                            </div>
                        </div>

                        <div className="flex justify-between text-xs text-slate-400 mb-6 font-mono bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                            <span className="flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-3 h-3" /> {results.success} Success</span>
                            <span className="flex items-center gap-1 text-red-400"><AlertCircle className="w-3 h-3" /> {results.failed} Failed</span>
                        </div>

                        <button
                            onClick={processBatch}
                            disabled={processing || matches.filter(m => m.status === 'ready').length === 0 || !isLoaded}
                            className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-2 transition-all shadow-lg ${processing || matches.filter(m => m.status === 'ready').length === 0 || !isLoaded
                                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)]'
                                }`}
                        >
                            {processing ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                            ) : (
                                <><PlayCircle className="w-5 h-5" /> Start Batch Upload</>
                            )}
                        </button>

                        {statusMessage && (
                            <p className="text-center text-xs text-slate-400 mt-4">{statusMessage}</p>
                        )}
                        {!isLoaded && (
                            <p className="text-center text-xs text-amber-400 mt-2 flex items-center justify-center gap-1">
                                <Loader2 className="w-3 h-3 animate-spin" /> Loading AI Models...
                            </p>
                        )}
                    </div>
                </div>

                {/* Right Area: Preview Table */}
                <div className="col-span-1 lg:col-span-2 bg-slate-800/40 border border-slate-700/50 rounded-2xl flex flex-col overflow-hidden shadow-xl min-h-[400px]">
                    <div className="p-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/60">
                        <h3 className="font-bold text-slate-200 flex items-center gap-2">
                            <Users className="w-5 h-5 text-purple-400" /> Match Preview
                        </h3>
                        <div className="text-xs font-mono text-slate-400">
                            {matches.length} Total Records
                        </div>
                    </div>

                    <div className="flex-1 overflow-auto p-4">
                        {matches.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-500">
                                <AlertCircle className="w-12 h-12 mb-4 opacity-30" />
                                <p>Upload CSV and Images to view mapping.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {matches.map((match, idx) => (
                                    <div key={idx} className={`p-3 rounded-xl border flex items-center gap-4 transition-colors ${match.status === 'success' ? 'bg-emerald-500/10 border-emerald-500/30' :
                                        match.status === 'error' ? 'bg-red-500/10 border-red-500/30' :
                                            match.status === 'processing' ? 'bg-blue-500/10 border-blue-500/30' :
                                                match.status === 'ready' ? 'bg-slate-700/30 border-slate-600' :
                                                    'bg-slate-800 border-slate-700 opacity-60'
                                        }`}>

                                        {/* Image Preview */}
                                        <div className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                            {match.preview ? (
                                                <img src={match.preview} alt={match.nin} className="w-full h-full object-cover" />
                                            ) : (
                                                <AlertCircle className="w-5 h-5 text-slate-600" />
                                            )}
                                        </div>

                                        {/* Data Details */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-baseline justify-between">
                                                <h4 className="text-sm font-bold text-slate-200 truncate">{match.name || 'Unknown Name'}</h4>
                                                <span className="text-xs font-mono text-slate-400">NIN: {match.nin || 'N/A'}</span>
                                            </div>

                                            <div className="mt-1 flex items-center gap-2">
                                                {match.status === 'success' && <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">Completed</span>}
                                                {match.status === 'processing' && <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded flex items-center gap-1"><Loader2 className="w-2 h-2 animate-spin" /> Processing</span>}
                                                {match.status === 'error' && <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-400/10 px-2 py-0.5 rounded truncate max-w-xs" title={match.errorMsg}>{match.errorMsg}</span>}
                                                {match.status === 'ready' && <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-600/30 px-2 py-0.5 rounded">Ready to Process</span>}
                                                {(match.status === 'missing_image' || match.status === 'invalid') && <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded truncate max-w-xs">{match.message}</span>}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BatchUpload;
