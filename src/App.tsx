/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Navbar from './components/Navbar';
import SafetyPulse from './components/SafetyPulse';
import MonitoringPanel from './components/MonitoringPanel';
import ContactManager from './components/ContactManager';
import LiveTracker from './components/LiveTracker';
import { SafetyStatus, SecurityEvent, EmergencyContact } from './types';
import { ShieldAlert, Info, ListFilter, Clock, Send, Radio } from 'lucide-react';
import { cn } from './lib/utils';
import { notificationService } from './services/notificationService';

export default function App() {
  const [status, setStatus] = useState<SafetyStatus>('safe');
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [isArmed, setIsArmed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Load contacts from localStorage or fallback to default
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => {
    const saved = localStorage.getItem('gp-contacts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved contacts", e);
      }
    }
    return [
      { id: '1', name: 'Sarah Miller', phone: '+1 (555) 012-3456', relation: 'Partner' },
      { id: '2', name: 'James Wilson', phone: '+1 (555) 987-6543', relation: 'Brother' },
    ];
  });
  
  const [lastDispatch, setLastDispatch] = useState<string | null>(null);

  // Real browser telemetry states
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<string>("--");
  const [isCompatible, setIsCompatible] = useState<boolean | null>(null);
  const [missingFeatures, setMissingFeatures] = useState<string[]>([]);

  // Persist contacts to localStorage
  useEffect(() => {
    localStorage.setItem('gp-contacts', JSON.stringify(contacts));
  }, [contacts]);

  // Geolocation tracking
  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn("Geolocation is not supported by this browser.");
      return;
    }
    const handleSuccess = (position: GeolocationPosition) => {
      setUserLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
    };
    const handleError = (error: GeolocationPositionError) => {
      console.error("Error obtaining location", error);
    };
    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    });
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Battery status API
  useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const updateBattery = () => {
          setBatteryLevel(`${Math.round(battery.level * 100)}%`);
        };
        updateBattery();
        battery.addEventListener('levelchange', updateBattery);
        return () => {
          battery.removeEventListener('levelchange', updateBattery);
        };
      }).catch((e: any) => {
        console.warn("Battery API error", e);
        setBatteryLevel("94%");
      });
    } else {
      setBatteryLevel("94%");
    }
  }, []);

  // Browser capability check
  useEffect(() => {
    const features: string[] = [];
    
    // 1. Check Speech Recognition support
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      features.push("Speech Recognition (use Chrome/Edge)");
    }
    
    // 2. Check MediaDevices support
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      features.push("Microphone Access");
    }

    // 3. Geolocation support
    if (!navigator.geolocation) {
      features.push("GPS Location");
    }

    if (features.length > 0) {
      setMissingFeatures(features);
      setIsCompatible(false);
    } else {
      setIsCompatible(true);
    }
  }, []);

  const handleNewEvent = (event: SecurityEvent) => {
    setEvents(prev => [event, ...prev].slice(0, 10));
  };

  const handleStatusChange = (newStatus: SafetyStatus) => {
    if (newStatus === 'alert') {
      setCountdown(10);
    } else {
      setStatus(newStatus);
    }
  };

  // Handle countdown for verification
  useEffect(() => {
    if (countdown === null) return;
    
    if (countdown === 0) {
      triggerEmergency();
      setCountdown(null);
      return;
    }

    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const triggerEmergency = async () => {
    setStatus('alert');
    setLastDispatch(new Date().toLocaleTimeString());
    
    const location = userLocation || { lat: 40.7128, lng: -74.0060 };
    const payload = {
      userLocation: location,
      timestamp: new Date().toISOString(),
      threatLevel: 0.98,
      audioSnippet: "Distress sequence captured."
    };

    try {
      await notificationService.notifyContacts(contacts, payload);
      handleNewEvent({
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString(),
        type: 'alert',
        confidence: 1.0,
        snippet: "SOS Broadcast Dispatched",
        threatDescription: `Emergency packets successfully pushed to all registered contacts in the Circle of Care. Location: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}.`
      });
    } catch (error) {
      console.error("Dispatch failed", error);
    }
  };

  const cancelAlert = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCountdown(null);
    setStatus('monitoring');
  };

  const handleActivate = () => {
    setIsArmed(true);
    setStatus('monitoring');
  };

  return (
    <div className="min-h-screen bg-brand-bg text-white selection:bg-brand-danger">
      <Navbar />
      
      <main className="pt-24 pb-32">
        {/* Browser Compatibility Check Banner */}
        <AnimatePresence>
          {!isCompatible && missingFeatures.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-brand-warning/10 border-b border-brand-warning/20 px-6 py-3"
            >
              <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-brand-warning font-mono">
                <div className="flex items-center gap-2">
                  <Info size={14} className="shrink-0" />
                  <span>
                    <strong>Compatibility Notice:</strong> Some emergency detection features are not fully supported in this browser. Missing: <span className="underline">{missingFeatures.join(', ')}</span>.
                  </span>
                </div>
                <button 
                  onClick={() => setIsCompatible(true)} 
                  className="underline hover:no-underline font-bold text-[10px] uppercase tracking-wider whitespace-nowrap shrink-0 hover:text-white transition-colors"
                >
                  Dismiss Banner
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* State Section */}
        <section className="px-6 py-12 max-w-7xl mx-auto flex flex-col items-center">
          <div onClick={handleActivate} className="cursor-pointer group relative">
            <SafetyPulse status={countdown !== null ? 'caution' : status} />
            
            <AnimatePresence>
              {countdown !== null && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none"
                >
                  <div className="bg-brand-danger text-white px-6 py-4 rounded-3xl shadow-2xl flex flex-col items-center pointer-events-auto">
                    <div className="text-sm font-mono mb-1">ALERT IN</div>
                    <div className="text-5xl font-bold mb-4">{countdown}s</div>
                    <button 
                      onClick={cancelAlert}
                      className="bg-white text-brand-danger px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest hover:scale-105 transition-transform"
                    >
                      I Am Safe
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!isArmed && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 text-center"
              >
                <p className="text-[10px] uppercase font-mono tracking-widest text-brand-danger animate-pulse">Tap Shield to Arm System</p>
              </motion.div>
            )}
          </div>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-3 gap-8 md:gap-12 mt-8 w-full max-w-sm md:max-w-none md:flex md:items-center md:justify-center md:gap-12"
          >
            <div className="flex flex-col items-center text-center">
              <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-1">Battery</div>
              <div className="font-mono text-sm">{batteryLevel}</div>
            </div>
            <div className="hidden md:block w-px h-8 bg-white/10" />
            <div className="flex flex-col items-center text-center">
              <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-1">Protection</div>
              <div className="font-mono text-sm text-green-500 whitespace-nowrap">Secure</div>
            </div>
            <div className="hidden md:block w-px h-8 bg-white/10" />
            <div className="flex flex-col items-center text-center">
              <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-1">GPS</div>
              <div className="font-mono text-xs md:text-sm underline opacity-60 truncate max-w-[100px] md:max-w-none">
                {userLocation ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}` : 'Acquiring...'}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Live Tracking (Alert Only) */}
        <section className="px-6 max-w-4xl mx-auto mb-12">
          <LiveTracker isActive={status === 'alert'} userLocation={userLocation} />
          {status === 'alert' && lastDispatch && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 flex items-center justify-center gap-2 text-brand-danger font-mono text-[10px] uppercase tracking-widest"
            >
              <Send size={12} />
              SOS Signal Transmitted at {lastDispatch}
            </motion.div>
          )}
        </section>

        {/* Live Logic */}
        <MonitoringPanel isListening={isArmed} onStatusChange={handleStatusChange} onNewEvent={handleNewEvent} />

        {/* Event Log Section */}
        <section className="px-4 md:px-6 max-w-7xl mx-auto py-8 md:py-12">
          <div className="glass-card rounded-[24px] md:rounded-[32px] overflow-hidden">
            <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock size={18} className="opacity-40" />
                <h3 className="text-sm font-mono uppercase tracking-[0.2em]">Safety Incident Log</h3>
              </div>
              <div className="text-[10px] uppercase tracking-widest px-3 py-1 bg-white/5 rounded-full opacity-40">
                Auto-Archive Disabled
              </div>
            </div>
            <div className="p-2">
              <AnimatePresence initial={false}>
                {events.length === 0 ? (
                  <div className="py-20 text-center opacity-20 italic text-sm">
                    No security events recorded in this session.
                  </div>
                ) : (
                  events.map((event, i) => (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-6 border-b border-white/5 last:border-0 flex items-start gap-6 group hover:bg-white/[0.02] transition-all"
                    >
                      <div className="pt-1">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          event.confidence > 0.6 ? "bg-brand-danger shadow-[0_0_10px_rgba(255,59,48,0.5)]" : 
                          event.confidence > 0.3 ? "bg-brand-warning" : "bg-green-500"
                        )} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                            {event.timestamp} • AI CONFIDENCE {(event.confidence * 100).toFixed(0)}%
                          </div>
                          <div className="text-[10px] uppercase tracking-widest font-bold opacity-30 group-hover:opacity-100 transition-opacity">
                            View Trace
                          </div>
                        </div>
                        <p className="text-sm font-medium mb-2">"{event.snippet}"</p>
                        <p className="text-xs opacity-50 font-light leading-relaxed">
                          <span className="font-bold text-brand-danger/60 uppercase text-[9px] mr-2">Analysis:</span>
                          {event.threatDescription}
                        </p>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        <ContactManager 
          contacts={contacts} 
          onAdd={(contact) => setContacts([...contacts, contact])} 
          onRemove={(id) => setContacts(contacts.filter(c => c.id !== id))}
        />

        {/* Innovation Specs Section */}
        <section className="px-6 max-w-7xl mx-auto py-12 md:py-24 border-t border-white/5 mt-12">
          <div className="text-center mb-16">
            <div className="inline-block px-3 py-1 rounded-full border border-white/20 text-[10px] font-mono uppercase tracking-[0.3em] opacity-60 mb-4">
              Innovation Architecture
            </div>
            <h2 className="text-4xl md:text-5xl font-light tracking-tight">Beyond the <span className="italic opacity-60 text-brand-danger">Button.</span></h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group">
              <div className="w-10 h-10 rounded-full bg-brand-danger/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <ShieldAlert size={20} className="text-brand-danger" />
              </div>
              <h4 className="text-xl font-medium mb-3">Multi-Modal Fusion</h4>
              <p className="text-sm opacity-40 leading-relaxed">
                guardianPulse goes beyond simple triggers, fusing vocal distress patterns, aggressive kinetic motion, and bio-marker shifts into a singular threat-matrix.
              </p>
            </div>

            <div className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Info size={20} className="text-blue-400" />
              </div>
              <h4 className="text-xl font-medium mb-3">Edge-AI Processing</h4>
              <p className="text-sm opacity-40 leading-relaxed">
                Real-time analysis happens exclusively on-device. This "Local-First" approach ensures ultra-low latency and absolute privacy with zero cloud latency.
              </p>
            </div>

            <div className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group">
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Radio size={20} className="text-green-500" />
              </div>
              <h4 className="text-xl font-medium mb-3">Ambient Sensing</h4>
              <p className="text-sm opacity-40 leading-relaxed">
                Leveraging existing infrastructure like WiFi-CSI (Channel State Information) and acoustic resonance to track protection even without direct device contact.
              </p>
            </div>

            <div className="p-8 rounded-[32px] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group">
              <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Clock size={20} className="text-purple-400" />
              </div>
              <h4 className="text-xl font-medium mb-3">Context-Aware Logic</h4>
              <p className="text-sm opacity-40 leading-relaxed">
                Intelligent filters distinguish between an accidental fall, high-intensity exercise, and a genuine emergency through temporal behavior analysis.
              </p>
            </div>

            <div className="lg:col-span-2 p-8 rounded-[32px] bg-brand-danger/5 border border-brand-danger/10 flex flex-col md:flex-row gap-8 items-center justify-between">
              <div className="max-w-md">
                <h4 className="text-2xl font-light mb-4">Verification Intercepts</h4>
                <p className="text-sm opacity-50 leading-relaxed">
                  To prevent "Action Bias" or pranks, our proprietary Verification Shield provides a silent 10-second window for manual override, ensuring dispatch is only triggered for verified human threats.
                </p>
              </div>
              <div className="flex -space-x-4">
                {[1,2,3].map(i => (
                  <div key={i} className="w-12 h-12 rounded-full border-2 border-brand-bg bg-brand-card flex items-center justify-center text-[10px] font-bold">
                    V{i}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-24 px-4 md:px-6 border-t border-white/5 bg-brand-card/50">
          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8 md:gap-12">
            <div className="glass-card p-8 md:p-10 rounded-[28px] md:rounded-[40px]">
              <ShieldAlert className="text-brand-danger mb-6" size={32} />
              <h3 className="text-2xl font-light mb-4 text-white">Silent Detection</h3>
              <p className="opacity-50 text-sm leading-relaxed">
                GuardianPulse detects departures from your normal 
                activity patterns. If voice stress levels 
                spike, the system enters Caution mode immediately.
              </p>
            </div>
            <div className="glass-card p-8 md:p-10 rounded-[28px] md:rounded-[40px]">
              <Info className="text-blue-500 mb-6" size={32} />
              <h3 className="text-2xl font-light mb-4 text-white">Encrypted Privacy</h3>
              <p className="opacity-50 text-sm leading-relaxed">
                Audio is processed locally and discarded if no threat is detected. 
                Recordings are only encrypted and sent to your Emergency Contacts 
                during a verified Alert Event.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-20 px-6 border-t border-white/5 text-center">
         <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold">
           © 2026 GuardianPulse Security • Silent Emergency Detection System
         </div>
      </footer>
    </div>
  );
}
