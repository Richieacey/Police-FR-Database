import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { Home, UserPlus, ScanFace, Database, ShieldAlert, Users, Menu, X } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import AddCriminal from './pages/AddCriminal';
import Scanner from './pages/Scanner';
import BatchUpload from './pages/BatchUpload';

const SidebarItem = ({ to, icon, label, onClick }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 ${isActive
        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_rgba(37,99,235,0.2)]'
        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
      }`
    }
  >
    {icon}
    <span className="font-medium">{label}</span>
  </NavLink>
);

const App = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <Router>
      <div className="flex flex-col lg:flex-row h-screen bg-[#070B14] text-slate-200 overflow-hidden font-sans selection:bg-blue-500/30 relative">
        {/* Glowing Background Elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-900/10 blur-[120px] pointer-events-none" />

        {/* Mobile Header (Hidden on Large Screens) */}
        <div className="lg:hidden shrink-0 h-16 bg-[#0B1221]/90 backdrop-blur-md border-b border-slate-800/50 flex items-center justify-between px-4 z-40 relative">
          <div className="flex items-center gap-2 text-blue-400">
            <img src="/logo.png" alt="Police Logo" className="w-8 h-8 object-contain" />
            <h1 className="text-lg font-bold tracking-wider text-slate-100 uppercase">FR-System</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-300 hover:text-white rounded-lg bg-slate-800/50 border border-slate-700/50">
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Sidebar Overlay for Mobile */}
        {isSidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={closeSidebar}
          />
        )}

        {/* Sidebar */}
        <aside className={`w-72 bg-[#0B1221]/95 backdrop-blur-xl border-r border-slate-800/50 flex flex-col z-50 fixed inset-y-0 left-0 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3 text-blue-400">
                <div className="p-1 rounded-xl">
                  <img src="/logo.png" alt="Police Logo" className="w-12 h-12 object-contain" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-wider text-slate-100 uppercase">FR-System</h1>
                  <p className="text-xs text-blue-400/80 uppercase tracking-widest font-semibold mt-1">Police Database</p>
                </div>
              </div>
              <button onClick={closeSidebar} className="lg:hidden p-2 text-slate-400 hover:text-white bg-slate-800/50 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-2">
              <SidebarItem to="/" icon={<Home className="w-5 h-5" />} label="Overview" onClick={closeSidebar} />
              <SidebarItem to="/database" icon={<Database className="w-5 h-5" />} label="Criminal Records" onClick={closeSidebar} />
              <SidebarItem to="/add" icon={<UserPlus className="w-5 h-5" />} label="Register Criminal" onClick={closeSidebar} />
              <SidebarItem to="/batch" icon={<Users className="w-5 h-5" />} label="Mass Registration" onClick={closeSidebar} />
              <SidebarItem to="/scan" icon={<ScanFace className="w-5 h-5" />} label="Live Scanner" onClick={closeSidebar} />
            </nav>
          </div>

          <div className="mt-auto p-6">
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 text-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-slate-300 font-medium">System Online</span>
              </div>
              <p className="text-slate-500 text-xs">Module active</p>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto relative z-10 p-4 lg:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/database" element={<Dashboard />} />
            <Route path="/add" element={<AddCriminal />} />
            <Route path="/batch" element={<BatchUpload />} />
            <Route path="/scan" element={<Scanner />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
