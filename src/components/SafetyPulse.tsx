import { motion } from 'motion/react';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SafetyStatus } from '../types';
import { cn } from '../lib/utils';

interface Props {
  status: SafetyStatus;
}

export default function SafetyPulse({ status }: Props) {
  const getStatusConfig = () => {
    switch (status) {
      case 'safe':
        return { 
          color: 'text-green-500', 
          bg: 'bg-green-500/10', 
          border: 'border-green-500/20',
          icon: ShieldCheck,
          label: 'Active Protection'
        };
      case 'monitoring':
        return { 
          color: 'text-blue-500', 
          bg: 'bg-blue-500/10', 
          border: 'border-blue-500/20',
          icon: Shield,
          label: 'Scanning Audio & Motion'
        };
      case 'caution':
        return { 
          color: 'text-brand-warning', 
          bg: 'bg-brand-warning/10', 
          border: 'border-brand-warning/20',
          icon: ShieldAlert,
          label: 'Unusual Patterns Detected'
        };
      case 'alert':
        return { 
          color: 'text-brand-danger', 
          bg: 'bg-brand-danger/10', 
          border: 'border-brand-danger/20',
          icon: ShieldAlert,
          label: 'Distress Signal Sent'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-12 md:py-20 relative">
      <div className="relative group">
        {/* Animated Scanning Radiials */}
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute inset-[-40px] opacity-20 pointer-events-none"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 4" />
          </svg>
        </motion.div>

        {/* Triple Pulse Rings for High Alert */}
        {(status === 'alert' || status === 'caution') && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: [0, 0.3, 0],
                  scale: [0.8, 2.5],
                }}
                transition={{ 
                  duration: 3,
                  repeat: Infinity,
                  delay: i * 1,
                  ease: "easeOut"
                }}
                className={cn(
                  "absolute w-48 h-48 rounded-full border",
                  status === 'alert' ? "border-brand-danger" : "border-brand-warning"
                )}
              />
            ))}
          </div>
        )}
        
        <motion.div
          animate={{
            scale: status === 'alert' ? [1, 1.05, 1] : 1,
            boxShadow: status === 'alert' ? 
              ['0 0 20px rgba(255,59,48,0.2)', '0 0 60px rgba(255,59,48,0.4)', '0 0 20px rgba(255,59,48,0.2)'] : 
              '0 0 0px transparent'
          }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "w-32 h-32 md:w-48 md:h-48 rounded-full border flex items-center justify-center relative z-10 backdrop-blur-xl transition-all duration-700 overflow-hidden",
            config.bg,
            config.border,
            status === 'alert' && "border-brand-danger/50"
          )}
        >
          {/* Inner Glitch/Scan Effect for Disturbed States */}
          {status !== 'safe' && (
            <motion.div 
              animate={{ y: [-100, 100] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 w-full h-[2px] bg-white/5 z-0"
            />
          )}

          <Icon className={cn("w-12 h-12 md:w-20 md:h-20 relative z-10 transition-all duration-700", config.color)} />
          
          {/* Subtle Inner Glow */}
          <div className="absolute inset-0 bg-radial-gradient(circle, white/5 0%, transparent 70%)" />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        key={status}
        className="mt-12 text-center"
      >
        <div className={cn("text-[10px] font-mono uppercase tracking-[0.6em] mb-3 font-bold", config.color)}>
          System {status === 'safe' ? 'Calibrated' : status}
        </div>
        <h2 className="text-2xl md:text-3xl font-light tracking-tight text-white/90 max-w-sm px-4">
          {config.label}
        </h2>
        
        {status === 'monitoring' && (
          <div className="mt-4 flex items-center justify-center gap-1.5 h-4">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ height: [4, 12, 4] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                className="w-1 bg-blue-500/40 rounded-full"
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
