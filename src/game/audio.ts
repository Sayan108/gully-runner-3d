// Indian Meme Sound & Street Audio Engine
// Procedural Web Audio API SFX (musical truck horn, rickshaw bell, dhol groove,
// police whistle, daily-soap Dhoom Tanana crash sting, Diwali rocket) + Hinglish meme voice lines!

export const MEME_LINES = {
  start: ["Chalo bhai! Traffic mein bhaag!", "Arre jaldi nikal!", "Horn OK Please!"],
  stumble: ["Oye! Side de!", "Bhai dekh ke!", "Arre yaar bach gaya!"],
  save: ["Bach gaya guru!", "Kya baat hai!", "Jalwa hai humara!"],
  magnet: ["Paisa hi paisa hoga!", "Sare rupay idhar lao!"],
  jetpack: ["Rocket pe nikal!", "System phaadh denge!"],
  sneakers: ["Upar ja re baba!", "Flying chappal boost!"],
  multiplier: ["Ek cutting chai aur!", "Double masala boost!"],
  hoverboard: ["Chetak mode on!", "Aaj toh surf karenge!"],
  horn: ["HORN OK PLEASE!", "Paa-Paa-Paan! Side do!", "Aage badho bhaiya!"],
  gameover: [
    "Khatam! Tata! Bye-bye!",
    "Challan kat gaya bhai!",
    "Moye moye!",
    "Gaya bhai, ghar ja!",
  ],
  newBest: ["Sharma ji ke bete se aage!", "Legend hai tu bhai!"],
} as const;

export type MemeCategory = keyof typeof MEME_LINES;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

class IndianMemeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private voiceEnabled = true;
  private coinStreak = 0;
  private lastCoinTime = 0;
  private grooveTimer: number | null = null;
  private grooveStep = 0;
  private preferredVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem("gully_runner_muted_v1") === "1";
      this.voiceEnabled = localStorage.getItem("gully_runner_voice_v1") !== "0";
    } catch {
      this.muted = false;
      this.voiceEnabled = true;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        this.preferredVoice =
          voices.find((v) => v.lang.startsWith("hi")) ||
          voices.find((v) => v.lang === "en-IN") ||
          voices.find((v) => v.lang.startsWith("en")) ||
          null;
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem("gully_runner_muted_v1", this.muted ? "1" : "0");
    } catch {
      // ignore
    }
    if (this.muted) {
      this.stopGroove();
      this.stopSpeech();
    }
    return this.muted;
  }

  public toggleVoice(): boolean {
    this.voiceEnabled = !this.voiceEnabled;
    try {
      localStorage.setItem("gully_runner_voice_v1", this.voiceEnabled ? "1" : "0");
    } catch {
      // ignore
    }
    if (!this.voiceEnabled) this.stopSpeech();
    return this.voiceEnabled;
  }

  public unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return null;
    return this.ctx;
  }

  private stopSpeech(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public speakMeme(category: MemeCategory, customText?: string): string {
    const line = customText ?? pick(MEME_LINES[category]);
    if (this.muted || !this.voiceEnabled) return line;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return line;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(line);
      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
        utter.lang = this.preferredVoice.lang;
      } else {
        utter.lang = "en-IN";
      }
      utter.rate = category === "gameover" ? 0.96 : 1.12;
      utter.pitch = category === "gameover" ? 0.9 : 1.16;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech errors
    }
    return line;
  }

  // Classic ascending ₹ coin bell ding
  public playRupee(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCoinTime < 0.45) {
      this.coinStreak = Math.min(this.coinStreak + 1, 10);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    // Slight Indian pentatonic feel
    const scale = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5, 3];
    const baseFreq = 680 * scale[this.coinStreak % scale.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Rickshaw / Cycle Tring-Tring on lane dodge
  public playLaneTring(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const offset of [0, 0.045]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(2200 + offset * 4000, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.045, now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    }
  }

  // Iconic Indian Highway Musical Truck Horn ("Paa-Paa-Paan!")
  public playIndianHorn(): string {
    const ctx = this.ready();
    if (ctx) {
      const now = ctx.currentTime;
      const melody = [
        { f: 440, t: 0, d: 0.11 },
        { f: 440, t: 0.13, d: 0.11 },
        { f: 523.25, t: 0.26, d: 0.14 },
        { f: 440, t: 0.42, d: 0.22 },
      ];
      for (const note of melody) {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc1.type = "sawtooth";
        osc2.type = "sawtooth";
        osc1.frequency.setValueAtTime(note.f, now + note.t);
        osc2.frequency.setValueAtTime(note.f * 1.25, now + note.t); // major third dual horn!
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100, now + note.t);
        filter.Q.setValueAtTime(1.6, now + note.t);

        gain.gain.setValueAtTime(0.001, now + note.t);
        gain.gain.linearRampToValueAtTime(0.09, now + note.t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now + note.t);
        osc2.start(now + note.t);
        osc1.stop(now + note.t + note.d + 0.02);
        osc2.stop(now + note.t + note.d + 0.02);
      }
    }
    return this.speakMeme("horn");
  }

  public playJump(superJump = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(superJump ? 210 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(superJump ? 780 : 540, now + (superJump ? 0.22 : 0.14));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (superJump ? 0.26 : 0.16));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playRoll(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.14);
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  // Sitar-like power-up arpeggio
  public playPowerUp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Raga Bhupali ascending! (Sa Re Ga Pa Dha Sa)
    const notes = [440, 493.88, 554.37, 659.25, 739.99, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playHoverboardStart(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic scooter kick-rev!
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.25);
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.2);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.35);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playShieldBreak(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 660, 440, 1175];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // Police whistle + stumble thud
  public playStumble(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = "sawtooth";
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    tGain.gain.setValueAtTime(0.15, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.22);

    // Quick hawaldar whistle trill
    const w = ctx.createOscillator();
    const wGain = ctx.createGain();
    w.type = "sine";
    w.frequency.setValueAtTime(2400, now + 0.04);
    w.frequency.setValueAtTime(2150, now + 0.09);
    w.frequency.setValueAtTime(2450, now + 0.14);
    wGain.gain.setValueAtTime(0.05, now + 0.04);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    w.connect(wGain);
    wGain.connect(ctx.destination);
    w.start(now + 0.04);
    w.stop(now + 0.3);
  }

  // Iconic Dramatic Indian TV Serial "Dhoom-Ta-Na-Na!" 3-hit crash sting + whistle!
  public playMemeCrash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Dramatic serial shock hits (dhoom - taa - naa!)
    const hits = [
      { f: 220, t: 0, d: 0.22 },
      { f: 207.65, t: 0.18, d: 0.22 },
      { f: 164.81, t: 0.36, d: 0.48 },
    ];
    for (const h of hits) {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(h.f, now + h.t);
      osc2.frequency.setValueAtTime(h.f * 0.5, now + h.t);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, now + h.t);
      filter.frequency.exponentialRampToValueAtTime(280, now + h.t + h.d);

      gain.gain.setValueAtTime(0.001, now + h.t);
      gain.gain.linearRampToValueAtTime(0.14, now + h.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + h.t + h.d);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + h.t);
      osc2.start(now + h.t);
      osc.stop(now + h.t + h.d + 0.03);
      osc2.stop(now + h.t + h.d + 0.03);
    }

    // Traffic police whistle
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = "sine";
    whistle.frequency.setValueAtTime(2300, now + 0.06);
    whistle.frequency.setValueAtTime(1950, now + 0.14);
    whistle.frequency.setValueAtTime(2350, now + 0.22);
    wGain.gain.setValueAtTime(0.06, now + 0.06);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    whistle.connect(wGain);
    wGain.connect(ctx.destination);
    whistle.start(now + 0.06);
    whistle.stop(now + 0.44);
  }

  public playCheckpoint(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  // Energetic Dhol-inspired Keherwa rhythm groove (Dha Ge Na Ti Na Ka Dhi Na)
  public startGroove(): void {
    if (this.grooveTimer !== null || this.muted) return;
    // 8-step Keherwa pattern: low baya ("Dha"/"Dhi") + high daya ("Na"/"Ti")
    const low = [1, 0, 0, 0, 0, 0, 1, 0];
    const mid = [0, 1, 0, 0, 0, 1, 0, 1];
    const high = [1, 0, 1, 1, 1, 0, 1, 1];
    const bassNotes = [110, 0, 110, 146.83, 164.81, 0, 130.81, 110];
    this.grooveStep = 0;
    this.grooveTimer = window.setInterval(() => {
      const ctx = this.ready();
      if (!ctx) return;
      const now = ctx.currentTime;
      const step = this.grooveStep % 8;

      if (low[step]) {
        const dhol = ctx.createOscillator();
        const g = ctx.createGain();
        dhol.type = "sine";
        dhol.frequency.setValueAtTime(140, now);
        dhol.frequency.exponentialRampToValueAtTime(64, now + 0.14);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        dhol.connect(g);
        g.connect(ctx.destination);
        dhol.start(now);
        dhol.stop(now + 0.19);
      }

      if (mid[step]) {
        const slap = ctx.createOscillator();
        const g = ctx.createGain();
        slap.type = "triangle";
        slap.frequency.setValueAtTime(280, now);
        slap.frequency.exponentialRampToValueAtTime(150, now + 0.08);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        slap.connect(g);
        g.connect(ctx.destination);
        slap.start(now);
        slap.stop(now + 0.1);
      }

      if (high[step]) {
        const ch = ctx.createOscillator();
        const g = ctx.createGain();
        ch.type = "square";
        ch.frequency.setValueAtTime(3400, now);
        g.gain.setValueAtTime(0.007, now);
        g.gain.exponentialRampToValueAtTime(0.0004, now + 0.028);
        ch.connect(g);
        g.connect(ctx.destination);
        ch.start(now);
        ch.stop(now + 0.032);
      }

      const bf = bassNotes[step];
      if (bf) {
        const bass = ctx.createOscillator();
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        bass.type = "sawtooth";
        bass.frequency.setValueAtTime(bf, now);
        f.type = "lowpass";
        f.frequency.setValueAtTime(320, now);
        g.gain.setValueAtTime(0.022, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        bass.connect(f);
        f.connect(g);
        g.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 0.14);
      }

      this.grooveStep += 1;
    }, 158);
  }

  public stopGroove(): void {
    if (this.grooveTimer !== null) {
      window.clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }
}

export const memeAudio = new IndianMemeAudioEngine();
