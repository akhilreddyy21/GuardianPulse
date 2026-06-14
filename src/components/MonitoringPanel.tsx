import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Loader2, Waves, Volume2, RefreshCw } from 'lucide-react';
import { analyzeDistressSignal } from '../services/gemini';
import { cn } from '../lib/utils';
import { SafetyStatus, SecurityEvent } from '../types';

interface Props {
  isListening: boolean;
  onStatusChange: (status: SafetyStatus) => void;
  onNewEvent: (event: SecurityEvent) => void;
}

const BAR_COUNT = 32;

export default function MonitoringPanel({ isListening, onStatusChange, onNewEvent }: Props) {
  const [transcript, setTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [voiceLevels, setVoiceLevels] = useState<number[]>(Array(BAR_COUNT).fill(4));
  const [motionData, setMotionData] = useState({ x: 0, y: 0, z: 0 });
  const [audioMode, setAudioMode] = useState<string>('Standby');
  const [micError, setMicError] = useState<string | null>(null);
  const [micReady, setMicReady] = useState(false);

  // Refs — never stale inside async callbacks
  const isListeningRef = useRef(isListening);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>(0);
  const transcriptHistoryRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnalyzedRef = useRef<string>('');
  const isAnalyzingRef = useRef(false);

  // Keep ref in sync with prop
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // ─── MAIN EFFECT: arm/disarm everything together ──────────────────────────
  useEffect(() => {
    if (!isListening) {
      teardown();
      return;
    }
    startup();
    return teardown;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);

  // ─── STARTUP: get mic once, share stream with AudioContext + SpeechRecognition
  const startup = useCallback(async () => {
    setMicError(null);
    setMicReady(false);

    // 1. Check Speech Recognition support
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setMicError('Speech Recognition not supported. Please use Chrome or Edge.');
      return;
    }

    let shouldRestart = true;
    let fallbackMode = false;

    // 2. Request mic once — share the stream
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      mediaStreamRef.current = stream;
      setMicReady(true);
    } catch (err: any) {
      console.error('Mic permission error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError('Microphone blocked. Click the 🔒 icon in your address bar and allow microphone access, then refresh.');
      } else {
        setMicError('Cannot access microphone: ' + err.message);
      }
      return;
    }

    // 3. Wire AudioContext visualizer from the same stream
    if (stream) {
      try {
        const audioCtx = new AudioContext();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!isListeningRef.current) return;
          if (!analyserRef.current) return;
          analyser.getByteFrequencyData(dataArray);
          const step = Math.max(1, Math.floor(dataArray.length / BAR_COUNT));
          const levels = Array.from({ length: BAR_COUNT }, (_, i) => {
            const val = dataArray[Math.min(i * step, dataArray.length - 1)] || 0;
            return Math.max(4, (val / 255) * 80);
          });
          setVoiceLevels(levels);
          const avg = levels.reduce((a, b) => a + b, 0) / levels.length;
          if (avg > 40) setAudioMode('High Amplitude');
          else if (avg > 15) setAudioMode('Active Capture');
          else setAudioMode('Passive Scan');
          animationFrameRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        console.warn('AudioContext visualizer failed:', e);
      }
    }

    // 4. Start SpeechRecognition
    const startRecognition = () => {
      if (!isListeningRef.current) return;

      // Clean up previous instance if any
      if (recognitionRef.current) {
        try { recognitionRef.current.onstart = null; } catch (_) {}
        try { recognitionRef.current.onresult = null; } catch (_) {}
        try { recognitionRef.current.onerror = null; } catch (_) {}
        try { recognitionRef.current.onend = null; } catch (_) {}
        try { recognitionRef.current.stop(); } catch (_) {}
        recognitionRef.current = null;
      }

      const recognition = new SpeechRecognitionClass();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        console.log('✅ SpeechRecognition started');
        setMicError(null);
      };

      recognition.onresult = (event: any) => {
        const result = event.results[event.results.length - 1];
        const text = result[0].transcript.trim();
        if (!text) return;

        // Build accumulated transcript including history
        const historyText = transcriptHistoryRef.current.join(' ');
        const fullTranscript = historyText ? `${historyText} ${text}` : text;
        setTranscript(fullTranscript);

        if (result.isFinal) {
          // Final result: analyze immediately
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          transcriptHistoryRef.current = [...transcriptHistoryRef.current.slice(-4), text];
          if (text !== lastAnalyzedRef.current) {
            lastAnalyzedRef.current = text;
            triggerAnalysis(text);
          }
        } else {
          // Interim: debounce 1.5s — triggers while user is still talking
          if (text.split(' ').length >= 3) {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(() => {
              if (text !== lastAnalyzedRef.current && !isAnalyzingRef.current) {
                lastAnalyzedRef.current = text;
                transcriptHistoryRef.current = [...transcriptHistoryRef.current.slice(-4), text];
                triggerAnalysis(text);
              }
            }, 1500);
          }
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition error:', event.error);

        // Handle microphone capture conflict with getUserMedia
        if (event.error === 'audio-capture' && !fallbackMode) {
          console.log('Microphone conflict detected. Releasing visualizer stream for fallback...');
          fallbackMode = true;
          
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(t => t.stop());
            mediaStreamRef.current = null;
          }
          if (audioContextRef.current) {
            audioContextRef.current.close().catch(() => {});
            audioContextRef.current = null;
          }
          setVoiceLevels(Array(BAR_COUNT).fill(4));
          setAudioMode('Speech Capture Only');
          return;
        }

        const criticalErrors = ['not-allowed', 'audio-capture', 'service-not-allowed', 'language-not-supported', 'bad-grammar'];
        if (criticalErrors.includes(event.error)) {
          shouldRestart = false;
          if (event.error === 'not-allowed') {
            setMicError('Microphone blocked. Allow access in your browser settings and refresh.');
          } else if (event.error === 'audio-capture') {
            setMicError('Microphone capture failed. It might be in use by another app or browser tab.');
          } else if (event.error === 'service-not-allowed') {
            setMicError('Speech recognition service not allowed by browser.');
          } else {
            setMicError(`Speech Recognition error: ${event.error}`);
          }
        }
      };

      recognition.onend = () => {
        console.log('SpeechRecognition ended. shouldRestart:', shouldRestart);
        if (shouldRestart && isListeningRef.current) {
          setTimeout(() => {
            if (shouldRestart && isListeningRef.current) {
              startRecognition();
            }
          }, 250);
        }
      };

      try {
        recognition.start();
      } catch (e) {
        console.error('Failed to start SpeechRecognition:', e);
        setMicError('Could not start voice detection. Please refresh the page.');
      }
    };

    startRecognition();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── TEARDOWN ─────────────────────────────────────────────────────────────
  const teardown = useCallback(() => {
    // Stop speech recognition
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
      recognitionRef.current = null;
    }
    // Stop audio visualizer
    cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    // Release microphone
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    // Clear timers & state
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    lastAnalyzedRef.current = '';
    transcriptHistoryRef.current = [];
    setVoiceLevels(Array(BAR_COUNT).fill(4));
    setAudioMode('Standby');
    setMicReady(false);
    setTranscript('');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── DEVICE MOTION ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isListening) return;
    const handleMotion = (e: DeviceMotionEvent) => {
      if (!e.acceleration) return;
      const { x, y, z } = e.acceleration;
      const force = Math.sqrt((x||0)**2 + (y||0)**2 + (z||0)**2);
      setMotionData({ x: x||0, y: y||0, z: z||0 });
      if (force > 25) {
        onStatusChange('alert');
        onNewEvent({
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date().toLocaleTimeString(),
          type: 'motion',
          confidence: 0.95,
          snippet: 'High-magnitude physical impact detected.',
          threatDescription: 'Accelerometer detected G-force exceeding safety threshold (Struggle/Fall signature).'
        });
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [isListening, onStatusChange, onNewEvent]);

  // ─── AI ANALYSIS ─────────────────────────────────────────────────────────
  const triggerAnalysis = async (text: string) => {
    if (isAnalyzingRef.current) return;
    isAnalyzingRef.current = true;
    setIsAnalyzing(true);

    const data = await analyzeDistressSignal(text, transcriptHistoryRef.current);
    
    isAnalyzingRef.current = false;
    setIsAnalyzing(false);

    if (!data) return;
    setResults(data);

    onNewEvent({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      type: 'voice',
      confidence: data.dangerLevel,
      snippet: text,
      threatDescription: data.clinicalSummary
    });

    if (data.shouldAlert) {
      onStatusChange('alert');
    } else if (data.dangerLevel > 0.4) {
      onStatusChange('caution');
    }
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className="grid lg:grid-cols-2 gap-6 md:gap-8 px-4 md:px-6 max-w-7xl mx-auto py-8 md:py-12">
      {/* ── LEFT: Live Audio Panel ── */}
      <div className="glass-card rounded-[24px] md:rounded-[32px] p-6 md:p-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-2 h-2 rounded-full",
              isListening && micReady ? "bg-brand-danger animate-pulse" :
              isListening ? "bg-brand-warning animate-pulse" : "bg-white/20"
            )} />
            <h3 className="text-sm font-mono uppercase tracking-widest opacity-60">
              {!isListening ? 'System Standby' : micReady ? 'Live Audio Stream' : 'Requesting Mic…'}
            </h3>
          </div>
          <motion.div
            animate={{ rotate: isListening && micReady ? 360 : 0 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          >
            {micError
              ? <MicOff size={18} className="text-brand-warning" />
              : <Mic size={18} className={isListening ? 'text-brand-danger' : 'opacity-40'} />
            }
          </motion.div>
        </div>

        {/* Waveform */}
        <div className="h-24 flex items-end justify-center gap-[3px] mb-8 overflow-hidden">
          {voiceLevels.map((level, i) => (
            <motion.div
              key={i}
              animate={{ height: level }}
              transition={{ duration: 0.08, ease: 'easeOut' }}
              className={cn(
                'w-[6px] rounded-full',
                isListening && micReady
                  ? i % 3 === 0 ? 'bg-brand-danger/60' : i % 3 === 1 ? 'bg-blue-500/50' : 'bg-purple-500/40'
                  : 'bg-white/5'
              )}
            />
          ))}
        </div>

        {/* Telemetry chips */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
            <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-1">Acoustic Topology</div>
            <div className="text-xs font-mono text-blue-400">{isListening ? audioMode : 'Standby'}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
            <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-1">Kinetic Sync</div>
            <div className="text-xs font-mono text-brand-danger">
              {isListening ? `${motionData.x.toFixed(1)} G` : 'Calibrating'}
            </div>
          </div>
        </div>

        {/* Transcript / error box */}
        <div className="p-6 rounded-2xl bg-white/5 border border-white/5 min-h-[100px] flex flex-col justify-center">
          <div className="text-[10px] uppercase tracking-widest opacity-30 font-bold mb-2">Live Transcript</div>
          {micError ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2 text-sm text-brand-warning">
                <MicOff size={15} className="shrink-0 mt-0.5" />
                <p className="leading-relaxed">{micError}</p>
              </div>
              {isListening && (
                <button
                  onClick={() => { setMicError(null); startup(); }}
                  className="flex items-center gap-2 self-start px-4 py-2 rounded-xl bg-brand-danger text-white text-xs font-bold uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all"
                >
                  <RefreshCw size={12} />
                  Retry Microphone
                </button>
              )}
            </div>
          ) : (
            <p className="text-sm italic opacity-80 leading-relaxed">
              {transcript
                ? `"${transcript}"`
                : isListening && micReady
                ? 'Listening for vocal patterns…'
                : isListening
                ? 'Awaiting microphone permission…'
                : 'Arm the system to begin analysis.'}
            </p>
          )}
        </div>
      </div>

      {/* ── RIGHT: AI Threat Evaluation ── */}
      <div className="glass-card rounded-[24px] md:rounded-[32px] p-6 md:p-8 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-sm font-mono uppercase tracking-widest opacity-60">AI Threat Evaluation</h3>
          <Volume2 size={18} className="opacity-40" />
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {isAnalyzing ? (
              <motion.div
                key="analyzing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12"
              >
                <Loader2 className="w-12 h-12 animate-spin mx-auto mb-6 opacity-20" />
                <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">Analyzing stress frequencies…</p>
              </motion.div>
            ) : results ? (
              <motion.div
                key="results"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-widest opacity-40">Risk Probability</span>
                  <span className={cn(
                    'text-3xl font-mono font-bold',
                    results.dangerLevel > 0.6 ? 'text-brand-danger' : results.dangerLevel > 0.3 ? 'text-brand-warning' : 'text-green-500'
                  )}>
                    {(results.dangerLevel * 100).toFixed(0)}%
                  </span>
                </div>

                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${results.dangerLevel * 100}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className={cn(
                      'h-full rounded-full',
                      results.dangerLevel > 0.6 ? 'bg-brand-danger' : results.dangerLevel > 0.3 ? 'bg-brand-warning' : 'bg-green-500'
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="text-[10px] uppercase tracking-widest opacity-40 mb-1">State</div>
                    <div className="font-medium">{results.detectedEmotion}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="text-[10px] uppercase tracking-widest opacity-40 mb-1">Response</div>
                    <div className={cn('font-medium', results.shouldAlert ? 'text-brand-danger' : 'text-green-500')}>
                      {results.shouldAlert ? 'Alerting Dispatch' : 'Silent Guard'}
                    </div>
                  </div>
                </div>

                {results.keywordTriggers?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {results.keywordTriggers.map((kw: string, i: number) => (
                      <span key={i} className="px-2 py-1 rounded-full bg-brand-danger/10 border border-brand-danger/20 text-[10px] uppercase tracking-widest text-brand-danger font-bold">
                        {kw}
                      </span>
                    ))}
                  </div>
                )}

                <div className="p-5 rounded-2xl bg-brand-danger/5 border border-brand-danger/10">
                  <div className="text-[10px] uppercase tracking-widest text-brand-danger font-bold mb-2">Acoustic Fingerprint</div>
                  <p className="text-sm opacity-80 leading-relaxed italic">"{results.clinicalSummary}"</p>
                </div>

                {results.escalationPattern && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-danger/10 border border-brand-danger/20">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-danger animate-ping" />
                    <span className="text-[10px] font-mono uppercase tracking-widest text-brand-danger font-bold">Escalation Pattern Detected</span>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                className="text-center py-12 opacity-30"
              >
                <Waves className="mx-auto mb-4" />
                <p className="text-xs uppercase tracking-widest">
                  {isListening && micReady ? 'Speak to trigger analysis…' : 'Arm the system to begin'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
