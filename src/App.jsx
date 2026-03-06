import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { Home, UserPlus, ScanFace, Database, ShieldAlert, Users } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import AddCriminal from './pages/AddCriminal';
import Scanner from './pages/Scanner';

import BatchUpload from './pages/BatchUpload';

const SidebarItem = ({ to, icon, label }) => (
  <NavLink
    to={to}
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
  return (
    <Router>
      <div className="flex h-screen bg-[#070B14] text-slate-200 overflow-hidden font-sans selection:bg-blue-500/30">
        {/* Glowing Background Elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-900/10 blur-[120px] pointer-events-none" />

        {/* Sidebar */}
        <aside className="w-72 bg-[#0B1221]/80 backdrop-blur-xl border-r border-slate-800/50 flex flex-col z-10">
          <div className="p-6">
            <div className="flex items-center gap-3 text-blue-400 mb-8">
              <div className="p-1 rounded-xl">
                <img src="/logo.png" alt="Police Logo" className="w-12 h-12 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-wider text-slate-100 uppercase">FR-System</h1>
                <p className="text-xs text-blue-400/80 uppercase tracking-widest font-semibold mt-1">Police Database</p>
              </div>
            </div>

            <nav className="flex flex-col gap-2">
              <SidebarItem to="/" icon={<Home className="w-5 h-5" />} label="Overview" />
              <SidebarItem to="/database" icon={<Database className="w-5 h-5" />} label="Criminal Records" />
              <SidebarItem to="/add" icon={<UserPlus className="w-5 h-5" />} label="Register Criminal" />
              <SidebarItem to="/batch" icon={<Users className="w-5 h-5" />} label="Mass Registration" />
              <SidebarItem to="/scan" icon={<ScanFace className="w-5 h-5" />} label="Live Scanner" />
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
        <main className="flex-1 overflow-auto relative z-10 p-8">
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
