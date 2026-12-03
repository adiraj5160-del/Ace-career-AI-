import React, { useState } from 'react';
import { Github, Linkedin, Mail, BrainCircuit } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { analyzeResume } from './lib/gemini';
import { ResumeAnalysis } from './types';
import { ResumeInput } from './components/ResumeInput';
import { Dashboard } from './components/Dashboard';
import { useAuth } from './contexts/AuthContext';
import { Login } from './components/Login';
import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { History } from './components/History';

export default function App() {
  const { user, loading } = useAuth();
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'home' | 'upload' | 'results' | 'history'>('home');

  const handleAnalyze = async (text: string, role: string, jd: string) => {
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    try {
      // Analyze via Backend API (History saving is handled on the backend now)
      const result = await analyzeResume(text, role, jd, user.uid);
      setAnalysis(result);
      setCurrentView('results');
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Analysis failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewHistoryReport = (item: ResumeAnalysis) => {
    setAnalysis(item);
    setCurrentView('results');
  };

  const handleReset = () => {
    setAnalysis(null);
    setError(null);
    setCurrentView('home');
  };

  if (loading) return null;
  if (!user) return <Login />;

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-800 flex flex-col">
      <Navbar onNavigate={setCurrentView} currentView={currentView} />

      <main className="flex-1 max-w-7xl mx-auto px-4 md:px-6 pt-12 w-full">
        <AnimatePresence mode="wait">
          {currentView === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <Home onStart={() => setCurrentView('upload')} />
            </motion.div>
          )}

          {currentView === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="py-12"
            >
              <div className="relative group">
                <div className="absolute inset-0 bg-blue-600/10 blur-[120px] -z-10" />
                <ResumeInput onAnalyze={handleAnalyze} isLoading={isLoading} />
              </div>
              {error && (
                <div className="max-w-3xl mx-auto mt-8 p-5 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm font-bold text-center shadow-lg shadow-red-500/5">
                  {error}
                </div>
              )}
            </motion.div>
          )}

          {currentView === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="py-12"
            >
              <History onSelect={handleViewHistoryReport} />
            </motion.div>
          )}

          {currentView === 'results' && analysis && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Dashboard data={analysis} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-auto pt-16 pb-12 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-left">
          <div className="col-span-1 md:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-6 h-6 text-blue-600" />
              <span className="font-black text-slate-900 text-xl tracking-tight">AceCareer AI</span>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed max-w-sm font-medium">
              Empowering students across Tier-1, Tier-2, and Tier-3 colleges in India to break the barriers of standard curriculum and excel in global hiring.
            </p>
          </div>
          <div>
            <h4 className="font-black text-slate-900 uppercase text-[10px] tracking-widest mb-6">Explore</h4>
            <div className="space-y-4 text-sm text-slate-500 font-bold">
              <p onClick={() => setCurrentView('home')} className="hover:text-blue-600 cursor-pointer transition-colors">Home Page</p>
              <p onClick={() => setCurrentView('upload')} className="hover:text-blue-600 cursor-pointer transition-colors">ATS Diagnostic</p>
              <p className="hover:text-blue-600 cursor-pointer transition-colors">Success Stories</p>
            </div>
          </div>
          <div>
            <h4 className="font-black text-slate-900 uppercase text-[10px] tracking-widest mb-6">Social Connect</h4>
            <div className="flex gap-4">
              <a 
                href="https://www.linkedin.com/in/aditya-ab118a2a2" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 bg-slate-50 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-all cursor-pointer inline-flex items-center justify-center text-slate-705"
                title="LinkedIn Profile"
              >
                <Linkedin className="w-5 h-5" />
              </a>
              <a 
                href="mailto:adiraj5160@gmail.com"
                className="p-2 bg-slate-50 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-all cursor-pointer inline-flex items-center justify-center text-slate-705"
                title="Contact Mail"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-slate-50 flex flex-col md:flex-row justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest gap-4">
          <p>© 2026 AceCareer AI. Engineered for India.</p>
          <div className="flex gap-8">
            <span className="hover:text-slate-600 cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-pointer transition-colors">Terms of Service</span>
          </div>
        </div>
      </footer>
    </div>
  );
}


