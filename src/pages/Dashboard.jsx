import React, { useState, useEffect } from 'react';
import { getAllCriminals } from '../api/criminals';
import { useFaceApi } from '../hooks/useFaceApi';
import { Search, MapPin, Calendar, Clock, Loader2, AlertTriangle } from 'lucide-react';

const Dashboard = () => {
    const [criminals, setCriminals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const { isLoaded, error } = useFaceApi();

    useEffect(() => {
        const fetchCriminals = async () => {
            try {
                const data = await getAllCriminals();
                setCriminals(data);
            } catch (err) {
                console.error('Failed to fetch criminals', err);
            } finally {
                setLoading(false);
            }
        };
        fetchCriminals();
    }, []);

    const filteredCriminals = criminals.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.nin.includes(search)
    );

    return (
        <div className="flex flex-col min-h-full">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300">
                        Criminal Database
                    </h2>
                    <p className="text-slate-400 mt-1 sm:mt-2 text-sm sm:text-base">Manage and view registered offenders.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto">
                    {!isLoaded ? (
                        <div className="flex justify-center items-center gap-2 text-amber-400 bg-amber-400/10 px-4 py-2 rounded-lg border border-amber-400/20">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span className="text-sm font-medium">Loading ML Models...</span>
                        </div>
                    ) : error ? (
                        <div className="flex justify-center items-center gap-2 text-red-400 bg-red-400/10 px-4 py-2 rounded-lg border border-red-400/20">
                            <AlertTriangle className="w-5 h-5" />
                            <span className="text-sm font-medium">Model Error</span>
                        </div>
                    ) : (
                        <div className="flex justify-center items-center gap-2 text-emerald-400 bg-emerald-400/10 px-4 py-2 rounded-lg border border-emerald-400/20">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-sm font-medium">Scanner Ready</span>
                        </div>
                    )}
                    <div className="relative w-full sm:w-auto">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                        <input
                            type="text"
                            placeholder="Search by ID or Name..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 pr-4 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 w-full sm:w-64 transition-all"
                        />
                    </div>
                </div>
            </header>

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-8">
                    {filteredCriminals.length === 0 ? (
                        <div className="col-span-full flex flex-col items-center justify-center h-64 text-slate-500">
                            <AlertTriangle className="w-12 h-12 mb-4 opacity-50" />
                            <p>No records found matching your search.</p>
                        </div>
                    ) : (
                        filteredCriminals.map(criminal => (
                            <div key={criminal.id} className="bg-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden hover:border-blue-500/30 transition-colors group">
                                <div className="aspect-square relative w-full bg-slate-900/50 overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent z-10" />
                                    <img
                                        src={criminal.photoUrl || '/placeholder.jpg'}
                                        alt={criminal.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute bottom-3 left-3 z-20">
                                        <span className="inline-block px-2 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded border border-red-500/20 backdrop-blur-md uppercase tracking-wider mb-2">
                                            Wanted Profile
                                        </span>
                                        <h3 className="text-xl font-bold text-white leading-tight">{criminal.name}</h3>
                                        <p className="text-slate-300 text-sm font-mono mt-1">NIN: {criminal.nin}</p>
                                    </div>
                                </div>

                                <div className="p-4 flex flex-col gap-3 text-sm border-t border-slate-800/80">
                                    <div className="flex items-center gap-3 text-slate-400">
                                        <Calendar className="w-4 h-4 text-blue-400" />
                                        <span>Last Arrest: {criminal.dateOfLastArrest ? new Date(criminal.dateOfLastArrest).toLocaleDateString() : 'Unknown'}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-slate-400">
                                        <Clock className="w-4 h-4 text-blue-400" />
                                        <span>Registered: {new Date(criminal.createdAt).toLocaleDateString()}</span>
                                    </div>

                                    <div className="mt-3 pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs text-slate-500 font-mono">
                                        <span>ID: {criminal.id.substring(0, 8)}...</span>
                                        <span className="flex flex-col items-end">
                                            <span className="text-emerald-500">128D Vect</span>
                                            <span>Extracted</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default Dashboard;
