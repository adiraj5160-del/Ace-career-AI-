import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, FileText, CheckCircle2, Star, ShieldCheck, Zap } from 'lucide-react';

interface HomeProps {
  onStart: () => void;
}

export const Home: React.FC<HomeProps> = ({ onStart }) => {
  const sampleResumes = [
    {
      name: "Saurabh Kumar",
      role: "Full Stack Engineer",
      college: "IIT Bombay",
      score: 92,
      tags: ["MERN Stack", "AWS", "Kubernetes"]
    },
    {
      name: "Ananya Iyer",
      role: "Data Scientist",
      college: "BITS Pilani",
      score: 88,
      tags: ["Python", "PyTorch", "Tableau"]
    },
    {
      name: "Vikram Singh",
      role: "DevOps Engineer",
      college: "DTU Delhi",
      score: 85,
      tags: ["Docker", "Terraform", "CI/CD"]
    }
  ];

  return (
    <div className="space-y-24 pb-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-24">
        <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#ff80b5] to-[#9089fc] opacity-10 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"></div>
        </div>

        <div className="text-center max-w-4xl mx-auto space-y-8 px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 text-blue-600 text-[10px] font-black uppercase tracking-widest border border-blue-200"
          >
            <Sparkles className="w-4 h-4" />
            Batch 2026 Career Transformation
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-8xl font-black text-slate-900 leading-tight tracking-tighter"
          >
            Your Resume, <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500">Supercharged.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-medium"
          >
            Bridge the gap between your skills and recruiter requirements with our industry-leading 
            ATS diagnostics tool. Designed specifically for Indian engineering freshers.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button 
              onClick={onStart}
              className="group relative flex items-center gap-3 px-8 py-5 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-2xl shadow-blue-500/30 hover:bg-blue-700 transition-all active:scale-95"
            >
              Analyze Your Resume
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Sample Resumes Section */}
      <section className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12">
          <div className="space-y-4">
            <h2 className="text-[11px] font-black text-blue-600 uppercase tracking-[0.3em]">Exemplary Success</h2>
            <h3 className="text-4xl font-black text-slate-900 tracking-tight">Optimized Performance Benchmarks</h3>
            <p className="text-slate-500 font-medium max-w-md">Look at how your peers are optimizing their profiles for top-tier Indian companies & MNCs.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           {sampleResumes.map((sample, i) => (
             <motion.div 
               key={i}
               whileHover={{ y: -10 }}
               className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm hover:shadow-2xl hover:shadow-blue-500/5 transition-all group"
             >
               <div className="flex justify-between items-start mb-8">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                    <FileText className="w-6 h-6 text-slate-400 group-hover:text-blue-600" />
                  </div>
                  <div className="text-right">
                    <div className="text-[20px] font-black text-slate-900 group-hover:text-blue-600 transition-colors">{sample.score}%</div>
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ATS Compatibility</div>
                  </div>
               </div>

               <div className="space-y-2 mb-8">
                 <h4 className="text-lg font-black text-slate-900 tracking-tight">{sample.name}</h4>
                 <p className="text-blue-600 text-xs font-black uppercase tracking-wider">{sample.role}</p>
                 <p className="text-slate-400 text-xs font-bold">{sample.college}</p>
               </div>

               <div className="flex flex-wrap gap-2 mb-8">
                 {sample.tags.map(tag => (
                   <span key={tag} className="text-[9px] font-black text-slate-500 bg-slate-50 px-2 py-1 rounded-full uppercase border border-slate-100">
                     {tag}
                   </span>
                 ))}
               </div>

               <div className="pt-6 border-t border-slate-50 flex items-center gap-2">
                 <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                 <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Profile Verified by AI</span>
               </div>
             </motion.div>
           ))}
        </div>
      </section>

      {/* Social Proof / Stats */}
      <section className="bg-[#0f172a] rounded-[48px] mx-6 p-12 md:py-20 md:px-16 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full -ml-48 -mt-48" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full -mr-48 -mb-48" />

        <div className="relative z-10 max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em]">Engineering Capstone Technical Highlights</h4>
            <h3 className="text-3xl md:text-4xl font-black text-white tracking-tight">System Architecture & Capabilities</h3>
            <p className="text-slate-400 text-sm font-medium max-w-xl mx-auto leading-relaxed">
              Designed as a final-year research prototype targeting next-gen recruitment challenges with low-latency LLM microservices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4 hover:bg-white/10 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-black text-sm uppercase tracking-wider">
                Vec
              </div>
              <h4 className="text-lg font-black text-white tracking-tight">768-D Semantic Embeddings</h4>
              <p className="text-slate-400 text-xs font-semibold leading-relaxed">
                Uses the high-fidelity <code>gemini-embedding-2-preview</code> model to translate resume documents to multi-dimensional vectors for semantic matching.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4 hover:bg-white/10 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-sm uppercase tracking-wider">
                Sim
              </div>
              <h4 className="text-lg font-black text-white tracking-tight">Smart Similarity Caching</h4>
              <p className="text-slate-400 text-xs font-semibold leading-relaxed">
                Implements custom multi-tiered cosine similarity algorithms (threshold ≥ 0.75) to re-use identical evaluations, preventing reduntant API latency.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4 hover:bg-white/10 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-sm uppercase tracking-wider">
                ATS
              </div>
              <h4 className="text-lg font-black text-white tracking-tight">Deterministic Scoring</h4>
              <p className="text-slate-400 text-xs font-semibold leading-relaxed">
                Applies strict recruiter criteria based on experience impact, skill depth, STAR syntax tracking, and formatting compliance for Indian job markets.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
