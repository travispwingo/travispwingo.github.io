// Start only on explicit opt-in. Chord voicings shift with each arrival.
export function soundscape() {
  let context,
    master,
    tones,
    engine,
    active = false;
  function tone(type, hz, gain, destination) {
    const osc = context.createOscillator(),
      level = context.createGain();
    osc.type = type;
    osc.frequency.value = hz;
    level.gain.value = gain;
    osc.connect(level).connect(destination);
    osc.start();
    return osc;
  }
  function start() {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    tones = [55, 82.4, 110.15, 164.8, 220.5].map((hz, i) => tone('sine', hz, 0.17 / (i + 1), master));
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 165;
    filter.connect(master);
    engine = tone('sawtooth', 41, 0.082, filter);
  }
  function sweep(from, to, seconds, volume) {
    if (!active) return;
    const env = context.createGain();
    env.connect(master);
    const t = context.currentTime;
    const osc = tone('sine', from, 1, env);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
    osc.stop(t + seconds);
    osc.onended = () => env.disconnect();
  }
  let lastSystem = -1,
    lastPower = -1;
  return {
    toggle() {
      if (!context) start();
      active = !active;
      if (active) context.resume();
      master.gain.setTargetAtTime(active ? 0.55 : 0, context.currentTime, 0.09);
      return active;
    },
    pause(hidden) {
      if (active) hidden ? context.suspend() : context.resume();
    },
    update(power, system) {
      if (!active) return;
      const t = context.currentTime;
      if (system !== lastSystem) {
        const base = [55, 73.42, 65.41, 49][system];
        tones.forEach((osc, i) =>
          osc.frequency.setTargetAtTime(base * [1, 1.498, 2.003, 2.997, 4.01][i], t, 0.55),
        );
        lastSystem = system;
      }
      if (Math.abs(power - lastPower) > 0.001) {
        engine.frequency.setTargetAtTime(38 + power * 80, t, 0.12);
        lastPower = power;
      }
    },
    scan() {
      sweep(1200, 280, 1.45, 0.13);
      sweep(1210, 290, 1.6, 0.07);
    },
    jump() {
      sweep(75, 1200, 1.6, 0.28);
      sweep(350, 23, 2.8, 0.24);
    },
  };
}
