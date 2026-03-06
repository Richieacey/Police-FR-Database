import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFaceApi } from '../hooks/useFaceApi';
import { addCriminal, uploadCriminalPhoto } from '../api/criminals';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, Fingerprint } from 'lucide-react';

const AddCriminal = () => {
    const [formData, setFormData] = useState({ nin: '', name: '', dateOfLastArrest: '' });
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);
    const imageRef = useRef(null);
    const navigate = useNavigate();
    const { isLoaded, getDescriptor } = useFaceApi();

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setStatus({ type: '', message: '' });
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isLoaded) {
            setStatus({ type: 'error', message: 'Face API models are still loading.' });
            return;
        }
        if (!imageFile || !formData.nin || !formData.name) {
            setStatus({ type: 'error', message: 'Please fill all required fields and upload a photo.' });
            return;
        }

        setLoading(true);
        setStatus({ type: 'info', message: 'Analyzing facial features...' });

        try {
            // 1. Extract Face Descriptor
            const descriptor = await getDescriptor(imageRef.current);
            if (!descriptor) {
                setStatus({ type: 'error', message: 'No recognizable face detected. Please use a clearer photo.' });
                setLoading(false);
                return;
            }

            setStatus({ type: 'info', message: 'Uploading encrypting photo...' });

            // 2. Upload Photo to Firebase Storage
            const photoUrl = await uploadCriminalPhoto(imageFile, formData.nin);

            setStatus({ type: 'info', message: 'Saving identity to registry...' });

            // 3. Save to Firestore
            const criminalData = {
                ...formData,
                photoUrl,
                faceDescriptor: descriptor
            };
            await addCriminal(criminalData);

            setStatus({ type: 'success', message: 'Criminal registered successfully! Redirecting...' });
            setTimeout(() => navigate('/database'), 2000);

        } catch (err) {
            console.error(err);
            setStatus({ type: 'error', message: err.message || 'Failed to register criminal.' });
        } finally {
            if (status.type !== 'success') setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-4 sm:py-8">
            <header className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-orange-400">
                    Register Suspect
                </h2>
                <p className="text-slate-400 mt-1 sm:mt-2 text-sm sm:text-base">Add a new identity to the biometric criminal database.</p>
            </header>

            <div className="bg-slate-800/40 border border-slate-700/50 p-5 sm:p-8 rounded-2xl shadow-xl backdrop-blur-sm">
                <form onSubmit={handleSubmit} className="gap-8 grid grid-cols-1 lg:grid-cols-2">

                    {/* Photo Upload Area */}
                    <div className="flex flex-col gap-4">
                        <label className="text-sm font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                            <Fingerprint className="w-4 h-4 text-blue-400" />
                            Biometric Photo
                        </label>

                        <div className="relative border-2 border-dashed border-slate-600 rounded-xl bg-slate-900/50 flex flex-col items-center justify-center h-80 overflow-hidden hover:border-blue-500/50 transition-colors group">
                            {previewUrl ? (
                                <>
                                    <img
                                        ref={imageRef}
                                        src={previewUrl}
                                        alt="Preview"
                                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                        crossOrigin="anonymous"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 via-slate-900/60 p-4">
                                        <p className="text-xs font-mono text-center text-blue-300">Biometric scan ready. Upload a different photo to replace.</p>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center p-6">
                                    <UploadCloud className="w-16 h-16 text-slate-500 mx-auto mb-4 group-hover:text-blue-400 transition-colors" />
                                    <p className="text-slate-300 font-medium mb-1">Upload Mugshot</p>
                                    <p className="text-slate-500 text-sm">Clear, front-facing visible face.</p>
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                disabled={loading}
                            />
                        </div>
                    </div>

                    {/* Form Fields Area */}
                    <div className="flex flex-col gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300 uppercase tracking-widest">National Identity Number (NIN)</label>
                            <input
                                type="text"
                                name="nin"
                                value={formData.nin}
                                onChange={handleInputChange}
                                required
                                className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-100 placeholder-slate-600"
                                placeholder="e.g. 1234567890"
                                disabled={loading}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Full Name / Alias</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                                className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-100 placeholder-slate-600"
                                placeholder="John Doe"
                                disabled={loading}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Date of Last Arrest (Optional)</label>
                            <input
                                type="date"
                                name="dateOfLastArrest"
                                value={formData.dateOfLastArrest}
                                onChange={handleInputChange}
                                className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-100 placeholder-slate-600 [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert"
                                disabled={loading}
                            />
                        </div>

                        {status.message && (
                            <div className={`p-4 rounded-lg flex items-center gap-3 text-sm font-medium ${status.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                status.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                    'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                }`}>
                                {status.type === 'error' ? <AlertCircle className="w-5 h-5" /> :
                                    status.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> :
                                        <Loader2 className="w-5 h-5 animate-spin" />}
                                {status.message}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !isLoaded}
                            className="mt-auto w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.4)] disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase tracking-widest text-sm flex justify-center items-center gap-2 relative overflow-hidden group"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                                    <span className="relative">Add to Database</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddCriminal;
