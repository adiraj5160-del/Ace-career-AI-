import React from 'react';
import { 
  CheckCircle2, 
  Copy, 
  Target, 
  Briefcase, 
  Rocket, 
  Zap, 
  Trophy 
} from 'lucide-react';
import { motion } from 'motion/react';
import { ResumeAnalysis } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';

interface DashboardProps {
  data: ResumeAnalysis;
  onReset: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ data, onReset }) => {
  const { user } = useAuth();
  const [copied, setCopied] = React.useState<string | null>(null);

  const atsScore = Number(data.atsScore) || 0;

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopied(section);
    setTimeout(() => setCopied(null), 2000);
  };

  const scoreColor = atsScore > 80 ? 'text-emerald-500' : atsScore > 60 ? 'text-amber-500' : 'text-rose-500';
  const scoreBg = atsScore > 80 ? 'bg-emerald-50' : atsScore > 60 ? 'bg-amber-50' : 'bg-rose-50';
  
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (atsScore / 100) * circumference;

  return (
    <div className="max-w-[1200px] mx-auto w-full space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Analysis Report</h2>
          <p className="text-slate-500 text-sm font-medium">Detailed diagnostics for {user?.displayName}'s career profile.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={onReset}
            className="flex items-center gap-2 text-[11px] font-black text-slate-600 hover:text-slate-900 uppercase tracking-[0.2em] bg-slate-100 px-4 py-2 rounded-xl border border-slate-200 transition-all hover:scale-105 active:scale-95"
          >
            <Trophy className="w-3.5 h-3.5" />
            Back to Home
          </button>
          <button 
            onClick={onReset}
            className="flex items-center gap-2 text-[11px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-[0.2em] bg-blue-50 px-4 py-2 rounded-xl border border-blue-100 transition-all hover:scale-105 active:scale-95 shadow-sm"
          >
            <Target className="w-3.5 h-3.5" />
            Run New Diagnostic
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_320px] gap-6">
        {/* Left Column: Metrics & Issues */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-100 p-8 rounded-[32px] shadow-sm relative overflow-hidden group hover:shadow-lg transition-all duration-500">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-blue-500/10 transition-all" />
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">
              ATS Score Matrix
            </h3>
            
            <div className="relative flex items-center justify-center mb-6">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  className="text-slate-100"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  strokeLinecap="round"
                  className={scoreColor}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span 
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-3xl font-black text-slate-900"
                >
                  {atsScore}
                </motion.span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Points</span>
              </div>
            </div>

            <div className="text-center space-y-1">
              <p className={cn("text-[10px] font-black px-3 py-1 rounded-full inline-block mb-2 uppercase tracking-widest", scoreBg, scoreColor)}>
                {atsScore >= 80 ? 'Elite Tier' : atsScore >= 60 ? 'Standard' : 'Needs Repair'}
              </p>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Your profile is more competitive than {atsScore}% of users.
              </p>
            </div>
          </section>

          <section className="bg-white border border-slate-100 p-8 rounded-[32px] shadow-sm flex-1 min-h-[300px]">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">
              Priority Issues
            </h3>
            <div className="space-y-4">
              {data.keyIssues.map((issue, i) => (
                <motion.div 
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                  key={i} 
                  className={cn(
                    "p-4 rounded-2xl text-[12px] font-bold border-l-4 shadow-sm",
                    i % 2 === 0 ? "bg-amber-50/50 border-amber-400 text-amber-900" : "bg-rose-50/50 border-rose-400 text-rose-900"
                  )}
                >
                  {issue}
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        {/* Center Column: Resume & Roadmap */}
        <div className="space-y-6 flex flex-col min-h-0">
          <section className="bg-[#0f172a] rounded-[32px] shadow-2xl flex-[1.4] flex flex-col min-h-0 relative group min-h-[450px] overflow-hidden border border-white/10">
            {/* IDE Header */}
            <div className="px-6 py-4 bg-white/5 border-b border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-6">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <span className="text-blue-400">blueprint.sh</span>
                  <span className="opacity-20">|</span>
                  <span>ATS Engine v2.4</span>
                </div>
              </div>
              <button 
                onClick={() => handleCopy(`${data.improvedResume.summary}\n\n${data.improvedResume.experience}\n\n${data.improvedResume.projects}`, 'improved')}
                className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all active:scale-90 border border-white/5"
                title="Copy full improvement text"
              >
                {copied === 'improved' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            
            <div className="flex flex-col flex-1 overflow-hidden p-8">
                <div className="flex-1 overflow-y-auto custom-scrollbar whitespace-pre-wrap font-mono text-[13px] leading-relaxed select-text">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1 }}
                  >
                    <span className="text-emerald-400 font-bold block mb-4 italic tracking-wider"># RECOMMENDATION_SUMMARY</span>
                    <p className="text-slate-300 mb-8 border-l-2 border-emerald-500/30 pl-4">{data.improvedResume.summary}</p>
                    
                    <span className="text-blue-400 font-bold block mb-4 italic tracking-wider"># EXPERIENCE_REDESIGN</span>
                    <p className="text-slate-300 mb-8 border-l-2 border-blue-500/30 pl-4">{data.improvedResume.experience}</p>
                    
                    <span className="text-purple-400 font-bold block mb-4 italic tracking-wider"># PROJECT_STRATEGY</span>
                    <p className="text-slate-300 border-l-2 border-purple-500/30 pl-4">{data.improvedResume.projects}</p>
                  </motion.div>
                </div>
            </div>
            
            {/* IDE Footer */}
            <div className="px-6 py-2 bg-white/5 border-t border-white/5 flex items-center justify-between text-[9px] font-bold text-slate-500 uppercase tracking-tight">
               <div className="flex gap-4">
                 <span>Ln 1, Col 1</span>
                 <span>UTF-8</span>
               </div>
               <div className="flex gap-4 items-center">
                 <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-emerald-500" /> 2.4ms Analysis</span>
                 <span className="text-emerald-500/80">● Optimized</span>
               </div>
            </div>
          </section>

          <section className="bg-white border border-slate-100 p-8 rounded-[32px] shadow-sm flex-1">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">
              2026 Skill Roadmap
            </h3>
            <div className="space-y-4 relative">
              <div className="absolute left-[7px] top-2 bottom-6 w-[2px] bg-slate-100" />
              {data.skillGaps.roadmap.map((step, i) => (
                <motion.div 
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.15 }}
                  key={i} 
                  className="roadmap-step group relative pl-8"
                >
                  <div className="dot-status absolute left-0 top-1.5 z-10 group-hover:bg-blue-600 transition-colors" />
                  <div>
                    <p className="text-[14px] font-black text-slate-900 mb-1">{step.step}</p>
                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Roles & Companies */}
        <div className="space-y-6">
          <section className="bg-[#0f172a] p-8 rounded-[32px] shadow-xl text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full" />
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">
              Prime Role Matches
            </h3>
            <div className="space-y-3">
              {data.recommendedRoles.map((role, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all cursor-default">
                  <div className="p-2 bg-blue-600/20 rounded-lg">
                    <Briefcase className="w-4 h-4 text-blue-400" />
                  </div>
                  <span className="text-[12px] font-bold text-slate-100">{role.role}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-100 p-8 rounded-[32px] shadow-sm">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">
              Hiring Targets
            </h3>
            <div className="space-y-2">
               {data.suggestedCompanies.dream.map((comp, i) => (
                 <div key={i} className="p-3 bg-indigo-50/30 rounded-2xl flex justify-between items-center group">
                    <span className="text-[13px] font-black text-indigo-900">{comp}</span>
                    <span className="text-[9px] font-black text-indigo-600 bg-indigo-100 px-2 py-1 rounded-full uppercase">Dream</span>
                 </div>
               ))}
               {data.suggestedCompanies.midTier.map((comp, i) => (
                 <div key={i+20} className="p-3 bg-slate-50/50 rounded-2xl flex justify-between items-center">
                    <span className="text-[13px] font-bold text-slate-700">{comp}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Growth</span>
                 </div>
               ))}
            </div>
          </section>

          <section className="bg-white border border-slate-100 p-8 rounded-[32px] shadow-sm flex-1">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Rocket className="w-4 h-4 text-emerald-500" />
              Upgrade Projects
            </h3>
            <div className="space-y-6">
              {data.projectIdeas.map((project, i) => (
                <div key={i} className="group cursor-help">
                  <h4 className="text-[13px] font-black text-slate-900 mb-1 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{project.title}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-medium line-clamp-2">{project.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
