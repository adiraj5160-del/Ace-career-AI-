import React, { useState, useRef } from 'react';
import { Upload, FileText, Send, Sparkles, FileUp, X, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import * as pdfjs from 'pdfjs-dist';

// Use local worker from node_modules via Vite's ?url import
// This is more reliable than CDN in many environments
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

interface ResumeInputProps {
  onAnalyze: (resumeText: string, targetRole: string, jobDescription: string) => void;
  isLoading: boolean;
}

export const ResumeInput: React.FC<ResumeInputProps> = ({ onAnalyze, isLoading }) => {
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extractTextFromPDF = async (file: File) => {
    setIsExtracting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      }
      
      setResumeText(fullText);
    } catch (error) {
      console.error('Extraction error:', error);
      alert('Failed to extract text from PDF. Please try pasting the text manually.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      extractTextFromPDF(selectedFile);
    } else if (selectedFile) {
      alert('Please upload a PDF file.');
    }
  };

  const removeFile = () => {
    setFile(null);
    setResumeText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeText.trim()) {
      onAnalyze(resumeText, targetRole || 'Software Engineer', jobDescription);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto w-full p-8 md:p-12 bg-white rounded-[40px] shadow-2xl shadow-blue-500/5 border border-slate-100 relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 blur-[100px] rounded-full -mr-32 -mt-32" />
      
      <div className="flex items-center gap-4 mb-10 relative z-10">
        <div className="p-4 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
          <FileUp className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Diagnostic Gateway</h2>
          <p className="text-slate-500 font-medium">Feed our AI your engineering profile and target role for immediate optimization.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
              Target Industry Role
            </label>
            <input
              type="text"
              placeholder="e.g. Fullstack Developer..."
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-bold placeholder:text-slate-300"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
              Job Description (Optional Context)
            </label>
            <input
              type="text"
              placeholder="Paste specific JD keywords or URL if any..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="w-full px-6 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-bold placeholder:text-slate-300"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
               Source Material (PDF)
             </label>
             <div 
               onClick={() => fileInputRef.current?.click()}
               className={cn(
                 "border-2 border-dashed border-slate-100 rounded-[32px] p-12 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all duration-500 group h-[260px]",
                 file && "bg-blue-50/30 border-blue-400"
               )}
             >
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleFileChange} 
                 accept=".pdf" 
                 className="hidden" 
               />
               {file ? (
                 <div className="flex flex-col items-center text-center">
                    <div className="p-4 bg-blue-100 rounded-2xl mb-4 group-hover:scale-110 transition-transform">
                      <FileText className="w-10 h-10 text-blue-600" />
                    </div>
                    <p className="font-black text-slate-900 truncate max-w-[240px] mb-1">{file.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Ready for Parsing</p>
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); removeFile(); }}
                      className="mt-6 p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
                    >
                      <X className="w-3.5 h-3.5" /> Purge File
                    </button>
                 </div>
               ) : (
                 <>
                   <div className="p-5 bg-slate-50 rounded-2xl mb-6 group-hover:bg-blue-100 transition-colors">
                    <Upload className="w-10 h-10 text-slate-300 group-hover:text-blue-500 transition-colors" />
                   </div>
                   <p className="font-black text-slate-900 mb-1">Upload Resume</p>
                   <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tighter">PDF Format Only • Max 5MB</p>
                 </>
               )}
             </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
              Manual Override (Text)
            </label>
            <div className="relative group">
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your raw career history here if you don't have a PDF..."
                disabled={!!file || isExtracting}
                className={cn(
                  "w-full px-6 py-6 rounded-[32px] border-2 border-slate-50 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-sans text-sm font-medium resize-none h-[260px] custom-scrollbar placeholder:text-slate-300",
                  (file || isExtracting) && "opacity-50 grayscale cursor-not-allowed"
                )}
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || isExtracting || !resumeText.trim()}
          className={cn(
            "w-full py-5 rounded-[24px] font-black text-white uppercase tracking-[0.2em] text-sm transition-all flex items-center justify-center gap-3 overflow-hidden group relative shadow-2xl shadow-blue-500/20",
            (isLoading || isExtracting || !resumeText.trim())
              ? "bg-slate-200 cursor-not-allowed" 
              : "bg-[#0f172a] hover:bg-black active:scale-[0.98]"
          )}
        >
          {isExtracting ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                <Sparkles className="w-5 h-5 text-blue-400" />
              </motion.div>
              Decompressing PDF...
            </>
          ) : isLoading ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                <Sparkles className="w-5 h-5 text-blue-400" />
              </motion.div>
              Accelerating Success...
            </>
          ) : (
            <>
              <Zap className="w-5 h-5 text-blue-400 group-hover:scale-125 transition-transform" />
              Initiate Diagnostic
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
};

