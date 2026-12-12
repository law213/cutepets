let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.08,
  when = 0,
): void {
  const ac = getCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  const t0 = ac.currentTime + when;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sfx = {
  tap(enabled: boolean) {
    if (!enabled) return;
    tone(520, 0.06, 'triangle', 0.05);
  },
  hatch(enabled: boolean) {
    if (!enabled) return;
    tone(392, 0.12, 'sine', 0.07, 0);
    tone(523, 0.14, 'sine', 0.07, 0.1);
    tone(659, 0.18, 'sine', 0.08, 0.2);
    tone(784, 0.22, 'triangle', 0.06, 0.32);
  },
  feed(enabled: boolean) {
    if (!enabled) return;
    tone(330, 0.08, 'square', 0.04);
    tone(440, 0.1, 'square', 0.04, 0.08);
  },
  play(enabled: boolean) {
    if (!enabled) return;
    tone(523, 0.08, 'triangle', 0.06);
    tone(659, 0.1, 'triangle', 0.06, 0.09);
  },
  clean(enabled: boolean) {
    if (!enabled) return;
    tone(880, 0.05, 'sine', 0.04);
    tone(990, 0.05, 'sine', 0.04, 0.05);
    tone(1100, 0.08, 'sine', 0.04, 0.1);
  },
  sleep(enabled: boolean) {
    if (!enabled) return;
    tone(349, 0.2, 'sine', 0.05);
    tone(294, 0.28, 'sine', 0.04, 0.18);
  },
  buy(enabled: boolean) {
    if (!enabled) return;
    tone(587, 0.08, 'triangle', 0.06);
    tone(784, 0.12, 'triangle', 0.06, 0.08);
  },
  win(enabled: boolean) {
    if (!enabled) return;
    tone(523, 0.1, 'sine', 0.07);
    tone(659, 0.1, 'sine', 0.07, 0.1);
    tone(784, 0.1, 'sine', 0.07, 0.2);
    tone(1046, 0.2, 'triangle', 0.08, 0.3);
  },
  lose(enabled: boolean) {
    if (!enabled) return;
    tone(300, 0.15, 'sawtooth', 0.04);
    tone(220, 0.22, 'sawtooth', 0.03, 0.12);
  },
  reward(enabled: boolean) {
    if (!enabled) return;
    tone(440, 0.08, 'sine', 0.06);
    tone(554, 0.08, 'sine', 0.06, 0.08);
    tone(659, 0.08, 'sine', 0.06, 0.16);
    tone(880, 0.18, 'triangle', 0.07, 0.24);
  },
  click(enabled: boolean) {
    if (!enabled) return;
    tone(640, 0.04, 'triangle', 0.035);
  },
  scoop(enabled: boolean) {
    if (!enabled) return;
    tone(200, 0.06, 'triangle', 0.05);
    tone(280, 0.08, 'triangle', 0.04, 0.06);
  },
};
