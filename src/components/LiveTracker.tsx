import { motion } from 'motion/react';
import { MapPin, Navigation, Timer, Crosshair } from 'lucide-react';
import { cn } from '../lib/utils';

interface Props {
  isActive: boolean;
  userLocation?: { lat: number; lng: number } | null;
}

export default function LiveTracker({ isActive, userLocation }: Props) {
  const lat = userLocation?.lat ?? 0;
  const lng = userLocation?.lng ?? 0;
  const hasLocation = userLocation !== null && userLocation !== undefined;

  return (
    <div className={cn(
      "glass-card rounded-[32px] overflow-hidden transition-all duration-1000",
      isActive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8 pointer-events-none"
    )}>
      <div className="p-8 border-b border-white/5 bg-brand-danger/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-brand-danger animate-ping" />
            <h3 className="text-sm font-mono uppercase tracking-[0.2em] text-brand-danger font-bold">Emergency Dispatch Active</h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono opacity-60">
            <Timer size={14} />
            ETA: 4m 12s
          </div>
        </div>
      </div>

      <div className="h-64 relative bg-[#0a0a0a] overflow-hidden">
        {/* Stylized Grid Map Background */}
        <div className="absolute inset-0 opacity-20" 
             style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        
        {/* Radar sweep animation */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48"
        >
          <div className="w-full h-full rounded-full"
               style={{ background: 'conic-gradient(from 0deg, transparent 0deg, rgba(255,59,48,0.15) 30deg, transparent 60deg)' }} />
        </motion.div>

        {/* Concentric range rings */}
        {[1, 2, 3].map(ring => (
          <div key={ring} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5"
               style={{ width: `${ring * 80}px`, height: `${ring * 80}px` }} />
        ))}

        {/* Animated Connecting Lines */}
        <svg className="absolute inset-0 w-full h-full">
          <motion.path
            d="M 50 200 L 300 100 L 600 220"
            fill="none"
            stroke="rgba(255,59,48,0.2)"
            strokeWidth="2"
            strokeDasharray="10 5"
            animate={{ strokeDashoffset: [0, -50] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </svg>

        {/* User Pulse */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <div className="w-4 h-4 bg-brand-danger rounded-full relative z-10" />
            <div className="absolute inset-0 w-4 h-4 bg-brand-danger rounded-full animate-ping" />
            <div className="absolute -top-12 -left-12 w-24 text-center">
              <div className="text-[10px] uppercase font-bold tracking-widest bg-brand-danger px-2 py-1 rounded text-white mb-1 shadow-lg">YOU</div>
            </div>
          </div>
        </div>

        {/* Responding Unit */}
        <motion.div 
          animate={{ x: [0, 100, 50], y: [0, -50, -20] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/4"
        >
          <div className="flex items-center gap-2 bg-blue-600 px-3 py-1.5 rounded-full shadow-xl">
            <Navigation size={12} className="text-white rotate-45" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-white">Unit R-402</span>
          </div>
        </motion.div>

        {/* Second Responding Unit */}
        <motion.div 
          animate={{ x: [-20, 60, 30], y: [20, -30, 10] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-1/3 right-1/4"
        >
          <div className="flex items-center gap-2 bg-green-600 px-3 py-1.5 rounded-full shadow-xl">
            <Crosshair size={12} className="text-white" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-white">EMS-17</span>
          </div>
        </motion.div>

        {/* Map Overlays */}
        <div className="absolute bottom-4 left-6 right-6 flex justify-between items-end">
          <div className="glass-card p-3 rounded-xl border-white/10 text-left">
            <div className="text-[8px] uppercase opacity-40 font-bold mb-1">
              {hasLocation ? 'Live GPS Coordinates' : 'GPS Acquiring...'}
            </div>
            <div className="text-[10px] font-mono flex items-center gap-1">
              {hasLocation ? (
                <>
                  <MapPin size={10} className="text-brand-danger" />
                  {lat.toFixed(4)}° {lat >= 0 ? 'N' : 'S'}, {Math.abs(lng).toFixed(4)}° {lng >= 0 ? 'E' : 'W'}
                </>
              ) : (
                <span className="animate-pulse">Acquiring satellite lock...</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 text-[9px] font-mono opacity-30 italic">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Live Location Sharing: ON
          </div>
        </div>
      </div>

      <div className="p-6 bg-white/[0.02]">
        <p className="text-xs text-center opacity-40 leading-loose uppercase tracking-[0.3em]">
          Police & Emergency Medical Services are tracking your beacon
        </p>
      </div>
    </div>
  );
}
