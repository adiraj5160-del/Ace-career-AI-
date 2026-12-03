import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, TrendingUp, ChevronRight, FileText, Target, Search, Trash2 } from 'lucide-react';
import { fetchHistory, deleteAnalysis, clearAllHistory } from '../lib/gemini';
import { useAuth } from '../contexts/AuthContext';
import { ResumeAnalysis } from '../types';
import { cn } from '../lib/utils';

interface HistoryItem extends ResumeAnalysis {
  id: string;
  createdAt: { _seconds: number; _nanoseconds: number } | any;
  targetRole: string;
  jobDescription: string;
}

interface HistoryProps {
  onSelect: (item: ResumeAnalysis) => void;
}

export const History: React.FC<HistoryProps> = ({ onSelect }) => {
  const { user } = useAuth();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Custom modals/flags instead of iframe-blocked standard window.confirm and alert
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [clearAllConfirm, setClearAllConfirm] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHistory = () => {
    if (user) {
      setLoading(true);
      fetchHistory(user.uid)
        .then(setHistory)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    const targetId = deleteConfirmId;
    setDeleteConfirmId(null);
    try {
      await deleteAnalysis(targetId);
      setHistory(prev => prev.filter(item => item.id !== targetId));
    } catch (e) {
      console.error("Delete failed:", e);
      setErrorMessage("Failed to delete this session. Please try again later.");
    }
  };

  const confirmClearAll = async () => {
    if (!user) return;
    setClearAllConfirm(false);
    try {
      await clearAllHistory(user.uid);
      setHistory([]);
    } catch (e) {
      console.error("Clear all failed:", e);
      setErrorMessage("Failed to completely wipe history logs. Please try again later.");
    }
  };

  const filteredHistory = history.filter(item => 
    (item.targetRole || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.jobDescription || '').toLowerCase().includes(search.toLowerCase())
  );

  const averageScore = history.length > 0
    ? Math.round(history.reduce((acc, curr) => acc + (Number(curr.atsScore) || 0), 0) / history.length)
    : 0;

  const scoreTrend = history.length > 1
    ? (Number(history[0].atsScore) || 0) - (Number(history[history.length - 1].atsScore) || 0)
    : 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
        />
        <p className="text-slate-500 font-bold animate-pulse">Syncing Diagnostic History...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Resume Evolution</h2>
          <p className="text-slate-500 font-medium">Tracking your path to elite candidate status.</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search history..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all"
            />
          </div>
          {history.length > 0 && (
            <button
              onClick={() => setClearAllConfirm(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 w-full sm:w-auto"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-2">
          <div className="p-2 bg-blue-50 w-fit rounded-lg">
            <Target className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{averageScore}</p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Average ATS Score</p>
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-2">
          <div className="p-2 bg-emerald-50 w-fit rounded-lg">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <p className={cn("text-3xl font-black", scoreTrend >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {scoreTrend > 0 ? `+${scoreTrend}` : scoreTrend}
          </p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overall Improvement</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-2">
          <div className="p-2 bg-purple-50 w-fit rounded-lg">
            <FileText className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{history.length}</p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Diagnostic Sessions</p>
        </div>
      </div>

      {/* History List */}
      <div className="bg-white border border-slate-100 rounded-[32px] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date & Role</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Score</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredHistory.map((item, i) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-slate-100 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-black text-slate-900">{item.targetRole}</p>
                        <p className="text-[11px] text-slate-500 font-bold flex items-center gap-1.5 mt-1">
                          <Calendar className="w-3 h-3" />
                          {item.createdAt?.toDate 
                            ? item.createdAt.toDate().toLocaleDateString()
                            : item.createdAt?._seconds 
                              ? new Date(item.createdAt._seconds * 1000).toLocaleDateString()
                              : 'Recent Session'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm",
                        item.atsScore >= 80 ? "bg-emerald-50 text-emerald-600" :
                        item.atsScore >= 60 ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
                      )}>
                        {item.atsScore}
                      </div>
                      <div className="hidden sm:block w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "h-full rounded-full transition-all duration-1000",
                            item.atsScore >= 80 ? "bg-emerald-500" :
                            item.atsScore >= 60 ? "bg-amber-400" : "bg-rose-400"
                          )}
                          style={{ width: `${item.atsScore}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button 
                        onClick={() => onSelect(item)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f172a] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all active:scale-95 shadow-lg shadow-black/5"
                      >
                        View Report
                        <ChevronRight className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirmId(item.id)}
                        className="p-2.5 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-xl transition-all active:scale-95"
                        title="Delete Session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-8 py-20 text-center">
                    <div className="max-w-xs mx-auto space-y-4">
                      <div className="p-4 bg-slate-50 w-fit mx-auto rounded-3xl">
                        <Search className="w-8 h-8 text-slate-300" />
                      </div>
                      <p className="text-slate-400 font-bold text-sm">No analysis reports found matching your criteria.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Confirmation Dialog for Single Delete */}
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setDeleteConfirmId(null)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-6 shadow-2xl border border-slate-100 relative z-10"
            >
              <div className="space-y-3 text-center">
                <div className="p-3 bg-rose-50 w-fit mx-auto rounded-full text-rose-500">
                  <Trash2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-slate-900">Delete Analysis?</h3>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  Are you sure you want to delete this diagnostic session? This will remove all associated job specifications and embeddings. This action is permanent.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-600/10 active:scale-95"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Confirmation Dialog for Clear All */}
      <AnimatePresence>
        {clearAllConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setClearAllConfirm(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-6 shadow-2xl border border-slate-100 relative z-10"
            >
              <div className="space-y-3 text-center">
                <div className="p-3 bg-rose-100 w-fit mx-auto rounded-full text-rose-600 animate-bounce">
                  <Trash2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-rose-600">Clear All History?</h3>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  CRITICAL WARNING: Are you sure you want to delete ALL your resume diagnostic history? This action is permanent and cannot be undone.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setClearAllConfirm(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95"
                >
                  Go Back
                </button>
                <button
                  onClick={confirmClearAll}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-600/20 active:scale-95"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Error Message Modal */}
      <AnimatePresence>
        {errorMessage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setErrorMessage(null)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-6 shadow-2xl border border-slate-100 text-center relative z-10"
            >
              <div className="space-y-3">
                <div className="text-rose-500 font-bold text-4xl mb-2">⚠</div>
                <h4 className="text-base font-black text-slate-900 font-sans">Operation Failed</h4>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">{errorMessage}</p>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="w-full py-3 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95"
              >
                Dismiss
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
