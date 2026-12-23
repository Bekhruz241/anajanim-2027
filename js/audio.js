/**
 * Festive New Year Holiday Sound Engine (Web Audio API — zero external dependencies).
 * Designed for 100% reliable synchronous browser autoplay unlock on first tap,
 * rich clearly audible loudness (celesta + harp + sleigh bells + lush string pad),
 * and a breathtaking triumphant finale swell when fireworks erupt!
 */
export class MagicAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.enabled = false;
    this.isFinale = false;
    this.stepTimer = null;
    this.step = 0;
    this.noiseBuffer = null;
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();

    // Strong clean master bus with soft dynamics compressor so music is full & loud without clipping
    this.master = this.ctx.createGain();
    this.master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.master.connect(this.ctx.destination);

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.18;
    comp.connect(this.master);

    // Warm stereo concert-hall echo/reverb network
    const delayL = this.ctx.createDelay(0.6);
    const delayR = this.ctx.createDelay(0.6);
    delayL.delayTime.value = 0.21;
    delayR.delayTime.value = 0.31;
    const fbL = this.ctx.createGain();
    const fbR = this.ctx.createGain();
    fbL.gain.value = 0.28;
    fbR.gain.value = 0.26;
    const revLP = this.ctx.createBiquadFilter();
    revLP.type = 'lowpass';
    revLP.frequency.value = 3200;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.38;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.85;
    this.musicGain.connect(comp);
    this.musicGain.connect(delayL);
    this.musicGain.connect(delayR);
    delayL.connect(fbL);
    fbL.connect(revLP);
    delayR.connect(fbR);
    fbR.connect(revLP);
    revLP.connect(wet);
    wet.connect(comp);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.92;
    this.sfxGain.connect(comp);

    const sr = this.ctx.sampleRate;
    const len = sr * 2.2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    return true;
  }

  /**
   * Synchronous unlock! Must be called directly inside pointer/click event handler.
   */
  enable() {
    if (!this._ensureContext()) return false;
    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch {
      // Ignore resume errors on restricted sandboxes
    }
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.05, this.master.gain.value), now);
    this.master.gain.linearRampToValueAtTime(1.0, now + 0.12);

    // Play an immediate sparkling opening chime inside the gesture frame so browser unlocks audio!
    this._playBell(523.25, now, 0.34, 1.8);
    this._playBell(659.25, now + 0.08, 0.28, 1.8);

    if (!this.stepTimer) {
      this._startHolidaySuite();
    }
    return true;
  }

  disable() {
    this.enabled = false;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.15);
  }

  toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    return this.enable();
  }

  setFinaleMode(flag) {
    this.isFinale = flag;
    if (flag && this.ctx && this.enabled) {
      this.playGrandFanfare();
    }
  }

  /**
   * Heartwarming, unmistakable festive New Year melody (inspired by classic holiday waltz & bells).
   * Rich 4-layer arrangement: celesta bells + bass pulse + lush string pads + sleigh bells.
   */
  _startHolidaySuite() {
    // Classic joyful winter holiday melody in C major (quarter/eighth grid, 340ms per step!)
    const melody = [
      // Phrase 1: "We wish you..." / sparkling holiday bell contour
      523.25, 0,   698.46, 698.46, 783.99, 698.46, 659.25, 587.33,
      587.33, 0,   783.99, 783.99, 880.0,  783.99, 698.46, 659.25,
      // Phrase 2: uplifting festive peak
      523.25, 0,   880.0,  880.0,  987.77, 880.0,  783.99, 698.46,
      587.33, 523.25, 523.25, 587.33, 783.99, 659.25, 698.46, 0,
      // Phrase 3: dreamy emotional music-box bridge
      1046.5, 987.77, 880.0, 783.99, 880.0, 1046.5, 1174.66, 0,
      1046.5, 880.0, 783.99, 659.25, 698.46, 783.99, 880.0, 0,
      // Phrase 4: warm glowing cadence
      783.99, 659.25, 783.99, 1046.5, 1174.66, 1046.5, 987.77, 880.0,
      783.99, 659.25, 587.33, 523.25, 523.25, 0, 0, 0,
    ];

    const chords = [
      [174.61, 261.63, 329.63], // Fmaj7 warmth
      [196.0,  293.66, 392.0],  // G
      [220.0,  261.63, 329.63], // Am
      [130.81, 261.63, 329.63], // C
      [174.61, 220.0,  261.63], // F
      [146.83, 220.0,  293.66], // Dm
      [196.0,  246.94, 293.66], // G
      [130.81, 196.0,  261.63], // C
    ];

    const tick = () => {
      if (!this.ctx || !this.enabled) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      const idx = this.step % melody.length;
      const note = melody[idx];

      // 1. Crisp clearly-audible celesta / music-box bell melody
      if (note > 0) {
        this._playBell(note, now, this.isFinale ? 0.34 : 0.27, 1.55);
        if (this.isFinale) {
          this._playBell(note * 0.5, now, 0.16, 1.75);
        }
      }

      // 2. Warm sustained orchestral string chord every 8 beats
      if (idx % 8 === 0) {
        const chord = chords[Math.floor(idx / 8) % chords.length];
        chord.forEach((f, ci) => {
          this._playPad(f, now, this.isFinale ? 0.14 : 0.1, 3.1, ci * 0.035);
        });
      }

      // 3. Soft pulsing warm bass note on strong beats
      if (idx % 4 === 0) {
        const chord = chords[Math.floor(idx / 8) % chords.length];
        this._playBass(chord[0] * 0.5, now, this.isFinale ? 0.2 : 0.14, 0.95);
      }

      // 4. Sparkling festive sleigh bells!
      if (idx % 2 === 0 || this.isFinale) {
        this._playSleighBell(now, this.isFinale ? 0.085 : 0.05);
      }

      // 5. Shimmering harp gliss twinkle in finale
      if (this.isFinale && idx % 4 === 2) {
        this._playBell(1046.5 * (Math.random() > 0.5 ? 1.25 : 1.5), now + 0.08, 0.14, 1.2);
      }

      this.step++;
    };

    this.stepTimer = setInterval(tick, 340);
  }

  _playBell(freq, start, peak, dur) {
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const o3 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const o2g = this.ctx.createGain();
    const o3g = this.ctx.createGain();

    o1.type = 'sine';
    o2.type = 'triangle';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(freq, start);
    o2.frequency.setValueAtTime(freq * 2.0, start);
    o3.frequency.setValueAtTime(freq * 3.0, start);
    o2g.gain.value = 0.22;
    o3g.gain.value = 0.08;

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);

    o1.connect(g);
    o2.connect(o2g);
    o2g.connect(g);
    o3.connect(o3g);
    o3g.connect(g);
    g.connect(this.musicGain);

    o1.start(start);
    o2.start(start);
    o3.start(start);
    o1.stop(start + dur + 0.05);
    o2.stop(start + dur + 0.05);
    o3.stop(start + dur + 0.05);
  }

  _playBass(freq, start, peak, dur) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(Math.max(55, freq), start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  _playPad(freq, start, peak, dur, delay = 0) {
    const o = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, start + delay);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, start + delay);

    g.gain.setValueAtTime(0.0001, start + delay);
    g.gain.linearRampToValueAtTime(peak, start + delay + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0008, start + delay + dur);

    o.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    o.start(start + delay);
    o.stop(start + delay + dur + 0.1);
  }

  _playSleighBell(start, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 6200 + Math.random() * 1800;
    hp.Q.value = 2.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, start + 0.13);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(start);
    src.stop(start + 0.14);
  }

  playGrandFanfare() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
      this._playBell(f, now + i * 0.07, 0.34, 2.8);
    });
    this._playPad(261.63, now, 0.16, 4.0);
    this._playPad(392.0, now, 0.14, 4.0);
    this._playSleighBell(now + 0.35, 0.12);
  }

  playPortalDive() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(240, now);
    flt.frequency.exponentialRampToValueAtTime(2600, now + 0.65);
    flt.frequency.exponentialRampToValueAtTime(340, now + 1.8);
    flt.Q.value = 1.3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.95);

    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this._playBell(f, now + i * 0.09, 0.24, 1.8);
    });
  }

  playLaunch(pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(860 + Math.random() * 380, now);
    flt.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
    flt.Q.value = 3.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    src.connect(flt);
    flt.connect(g);
    this._connectPanned(g, pan);
    src.start(now);
    src.stop(now + 0.55);
  }

  playBurst(intensity = 1, pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(1, 0.58 + intensity * 0.42);

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.48);
    oGain.gain.setValueAtTime(0.45 * vol, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(oGain);
    this._connectPanned(oGain, pan);
    osc.start(now);
    osc.stop(now + 0.55);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 1.0);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.32 * vol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    src.connect(lp);
    lp.connect(nGain);
    this._connectPanned(nGain, pan);
    src.start(now);
    src.stop(now + 1.25);
  }

  _connectPanned(node, pan = 0) {
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(p);
      p.connect(this.sfxGain);
    } else {
      node.connect(this.sfxGain);
    }
  }
}
