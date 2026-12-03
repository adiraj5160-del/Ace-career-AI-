import React from 'react';
import { BrainCircuit, LogOut, FileUp, Home as HomeIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  onNavigate: (view: 'home' | 'upload' | 'history') => void;
  currentView: 'home' | 'upload' | 'results' | 'history';
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentView }) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-[#0f172a] border-b border-white/5 backdrop-blur-md bg-opacity-95 shadow-xl">
      <div className="max-w-[1200px] mx-auto px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => onNavigate('home')}>
          <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform">
            <BrainCircuit className="w-6 h-6 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-white leading-none">AceCareer</span>
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-1">ATS Diagnostics</span>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center gap-8">
          <button 
            onClick={() => onNavigate('home')}
            className={`text-sm font-bold transition-colors ${currentView === 'home' ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
          >
            Home
          </button>
          <button 
            onClick={() => onNavigate('history')}
            className={`text-sm font-bold transition-colors ${currentView === 'history' ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
          >
            History
          </button>
          <button 
            onClick={() => onNavigate('upload')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              currentView === 'upload' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            <FileUp className="w-4 h-4" />
            Upload Resume
          </button>
        </nav>

        <div className="flex items-center gap-4">
           <div className="flex items-center gap-3 py-1.5 px-3 bg-white/5 rounded-2xl border border-white/10">
              <img 
                src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName}`} 
                alt="Avatar" 
                className="w-8 h-8 rounded-full border-2 border-blue-500/50"
                referrerPolicy="no-referrer"
              />
              <div className="hidden sm:flex flex-col">
                <span className="text-sm font-bold text-white leading-tight">{user?.displayName}</span>
                <span className="text-[10px] text-slate-400 font-medium">Engineer</span>
              </div>
              <button 
                onClick={logout}
                className="ml-2 p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-red-400"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
           </div>
        </div>
      </div>
    </header>
  );
};
