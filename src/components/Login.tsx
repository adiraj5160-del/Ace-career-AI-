import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Sparkles, ShieldCheck, Zap, Rocket } from 'lucide-react';
import { motion } from 'motion/react';

export const Login: React.FC = () => {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 bg-white rounded-[32px] overflow-hidden shadow-2xl shadow-slate-200/50">
        {/* Left Side: Branding & Info */}
        <div className="bg-[#0f172a] p-12 flex flex-col justify-between text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 blur-[120px] rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 blur-[120px] rounded-full -ml-32 -mb-32" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-12">
              <div className="p-2 bg-accent rounded-lg">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">AceCareer AI</span>
            </div>
            
            <h1 className="text-4xl font-bold leading-tight mb-6">
              Engineering Your <span className="text-accent underline decoration-4 underline-offset-4">Success</span> Through AI.
            </h1>
            
            <p className="text-slate-400 text-lg leading-relaxed mb-8">
              The ultimate ATS optimization tool for India's next generation of engineering talent. 
              Built for campus placements 2024-26.
            </p>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Zap className="w-5 h-5 text-accent" />
                <span>Real-time ATS Scoring Diagnostics</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Sparkles className="w-5 h-5 text-accent" />
                <span>AI-Driven Resume Overhaul</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Rocket className="w-5 h-5 text-accent" />
                <span>Personalized Project Roadmap</span>
              </div>
            </div>
          </div>
          
          <div className="relative z-10 pt-12 mt-auto">
            <p className="text-slate-500 text-xs uppercase tracking-[0.2em] font-bold">Trusted by 50,000+ Students</p>
          </div>
        </div>

        {/* Right Side: Login Action */}
        <div className="p-12 flex flex-col items-center justify-center">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Welcome Back</h2>
            <p className="text-slate-500">Sign in to access your dashboard and resume history</p>
          </div>

          <button
            onClick={login}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-slate-100 p-4 rounded-2xl hover:bg-slate-50 hover:border-slate-200 transition-all font-semibold text-slate-700 active:scale-[0.98] group"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" referrerPolicy="no-referrer" />
            Continue with Google
          </button>

          <p className="mt-8 text-xs text-slate-400 text-center max-w-[280px]">
            By continuing, you agree to our Terms of Service and Privacy Policy. 
            All your data is encrypted and secure.
          </p>
        </div>
      </div>
    </div>
  );
};
