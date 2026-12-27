import type { ExhaustStyle } from '@/types/configurator';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

interface ActiveEngineSession {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  osc3: OscillatorNode;
  filter: BiquadFilterNode;
  master: GainNode;
  baseFreq: number;
  maxFreq: number;
  maxFilter: number;
  style: ExhaustStyle;
  limiterTimer: number | null;
  stopTimer: number | null;
  isHolding: boolean;
}

let activeSession: ActiveEngineSession | null = null;

function playCrackleBurst(ctx: AudioContext, destination: AudioNode, style: ExhaustStyle) {
  const now = ctx.currentTime;
  const len = style === 'quad' ? 0.55 : 0.35;
  const bufferSize = Math.floor(ctx.sampleRate * len);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const threshold = style === 'quad' ? 0.978 : 0.986;

  for (let i = 0; i < bufferSize; i++) {
    const fade = 1 - i / bufferSize;
    data[i] = Math.random() > threshold ? (Math.random() * 2 - 1) * fade * 0.9 : 0;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(style === 'quad' ? 1150 : 880, now);
  bandpass.Q.setValueAtTime(1.1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(style === 'quad' ? 0.28 : 0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + len);

  noise.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(destination);
  noise.start(now);
  noise.stop(now + len + 0.02);
}

/**
 * Start holding the gas pedal — realistic inline-6 RPM climb with redline limiter bounce!
 */
export function startExhaustRev(style: ExhaustStyle = 'dual'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Stop any previous fading engine cleanly
  if (activeSession) {
    if (activeSession.limiterTimer !== null) window.clearInterval(activeSession.limiterTimer);
    if (activeSession.stopTimer !== null) window.clearTimeout(activeSession.stopTimer);
    try {
      activeSession.master.gain.cancelScheduledValues(ctx.currentTime);
      activeSession.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
      activeSession.osc1.stop(ctx.currentTime + 0.08);
      activeSession.osc2.stop(ctx.currentTime + 0.08);
      activeSession.osc3.stop(ctx.currentTime + 0.08);
    } catch {
      // Ignore already stopped oscillators
    }
    activeSession = null;
  }

  const now = ctx.currentTime;
  const baseFreq = style === 'quad' ? 62 : style === 'dual' ? 56 : 50;
  const maxFreq = style === 'quad' ? 245 : style === 'dual' ? 210 : 175;
  const maxFilter = style === 'quad' ? 1450 : style === 'dual' ? 1050 : 720;
  const peakGain = style === 'quad' ? 0.18 : style === 'dual' ? 0.145 : 0.115;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(peakGain * 0.72, now + 0.08);
  master.gain.linearRampToValueAtTime(peakGain, now + 0.45);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(style === 'quad' ? 4.4 : 3.0, now);
  filter.frequency.setValueAtTime(220, now);
  filter.frequency.exponentialRampToValueAtTime(maxFilter, now + 0.92);

  // 3-harmonic BMW inline-6 note (fundamental + fifth + exhaust rasp)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const osc3 = ctx.createOscillator();
  const g2 = ctx.createGain();
  const g3 = ctx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc3.type = 'sawtooth';
  g2.gain.setValueAtTime(0.55, now);
  g3.gain.setValueAtTime(style === 'quad' ? 0.28 : 0.18, now);

  osc1.frequency.setValueAtTime(baseFreq, now);
  osc1.frequency.exponentialRampToValueAtTime(maxFreq, now + 0.95);

  osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
  osc2.frequency.exponentialRampToValueAtTime(maxFreq * 1.5, now + 0.95);

  osc3.frequency.setValueAtTime(baseFreq * 3.0, now);
  osc3.frequency.exponentialRampToValueAtTime(maxFreq * 3.0, now + 0.95);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  osc3.connect(g3);
  g3.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc3.start(now);

  const session: ActiveEngineSession = {
    osc1,
    osc2,
    osc3,
    filter,
    master,
    baseFreq,
    maxFreq,
    maxFilter,
    style,
    limiterTimer: null,
    stopTimer: null,
    isHolding: true,
  };

  // Authentic redline rev-limiter bounce when held near max RPM!
  let high = false;
  session.limiterTimer = window.setInterval(() => {
    if (!session.isHolding || !sharedAudioCtx) return;
    const t = sharedAudioCtx.currentTime;
    if (t - now < 0.98) return;
    high = !high;
    const mult = high ? 1.03 : 0.94;
    session.osc1.frequency.setTargetAtTime(session.maxFreq * mult, t, 0.02);
    session.osc2.frequency.setTargetAtTime(session.maxFreq * 1.5 * mult, t, 0.02);
    session.osc3.frequency.setTargetAtTime(session.maxFreq * 3.0 * mult, t, 0.02);
    session.master.gain.setTargetAtTime(high ? peakGain * 1.08 : peakGain * 0.72, t, 0.015);
  }, 68);

  activeSession = session;
}

/**
 * Release the gas pedal — drops RPM smoothly with M-Performance pops & crackles!
 */
export function stopExhaustRev(): void {
  const session = activeSession;
  const ctx = sharedAudioCtx;
  if (!session || !ctx || !session.isHolding) return;

  session.isHolding = false;
  if (session.limiterTimer !== null) {
    window.clearInterval(session.limiterTimer);
    session.limiterTimer = null;
  }

  const now = ctx.currentTime;
  const dropTime = 0.78;

  session.osc1.frequency.cancelScheduledValues(now);
  session.osc2.frequency.cancelScheduledValues(now);
  session.osc3.frequency.cancelScheduledValues(now);
  session.filter.frequency.cancelScheduledValues(now);
  session.master.gain.cancelScheduledValues(now);

  session.osc1.frequency.setTargetAtTime(session.baseFreq * 0.9, now, 0.2);
  session.osc2.frequency.setTargetAtTime(session.baseFreq * 1.35, now, 0.2);
  session.osc3.frequency.setTargetAtTime(session.baseFreq * 2.7, now, 0.2);
  session.filter.frequency.setTargetAtTime(175, now, 0.16);
  session.master.gain.setTargetAtTime(0.0001, now, 0.22);

  if (session.style !== 'single') {
    playCrackleBurst(ctx, session.filter, session.style);
  }

  session.stopTimer = window.setTimeout(() => {
    try {
      session.osc1.stop();
      session.osc2.stop();
      session.osc3.stop();
    } catch {
      // Ignore already stopped oscillators
    }
    if (activeSession === session) activeSession = null;
  }, dropTime * 1000 + 250);
}

/** Quick single-tap rev burst (used by panel Test Rev button) */
export function playExhaustRev(style: ExhaustStyle = 'dual'): void {
  startExhaustRev(style);
  window.setTimeout(() => {
    stopExhaustRev();
  }, 620);
}
