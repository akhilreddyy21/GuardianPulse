import { motion } from 'motion/react';
import { Shield, Radio, Activity, Settings, User } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-4 md:px-6 py-4 flex items-center justify-between border-b border-white/5 bg-brand-bg/80 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-brand-danger flex items-center justify-center text-white glow-danger">
          <Shield size={18} fill="currentColor" />
        </div>
        <span className="font-mono text-sm font-bold uppercase tracking-[0.3em] hidden sm:block">GuardianPulse</span>
        <span className="font-mono text-sm font-bold uppercase tracking-[0.3em] sm:hidden">GP</span>
      </div>
      
      <div className="hidden lg:flex items-center gap-8 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
        <a href="#" className="hover:text-white transition-colors flex items-center gap-2">
          <Radio size={12} className="text-brand-danger" /> Live Monitor
        </a>
        <a href="#" className="hover:text-white transition-colors">Emergency Contacts</a>
        <a href="#" className="hover:text-white transition-colors">Alert History</a>
      </div>

      <div className="flex items-center gap-2">
        <button className="hidden xs:block p-2 hover:bg-white/5 rounded-full transition-colors text-white/40 hover:text-white">
          <Settings size={20} />
        </button>
        <div className="hidden xs:block h-4 w-px bg-white/10 mx-2" />
        <button className="flex items-center gap-2 bg-white/5 px-3 md:px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all border border-white/5">
          <User size={16} /> <span className="hidden xs:block">Dashboard</span>
        </button>
      </div>
    </nav>
  );
}
