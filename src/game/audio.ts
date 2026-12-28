// Indian Meme Audio Engine — Real Original Meme MP3 Clips + Crisp Gameplay Web Audio SFX!

export const MEME_CLIPS = {
  start: [{ file: "./sounds/chalo.mp3", label: "Chalo!" }],
  horn: [
    { file: "./sounds/horn.mp3", label: "HORN OK PLEASE!" },
    { file: "./sounds/jaldi_hato.mp3", label: "Jaldi waha se hato!" },
  ],
  stumble: [
    { file: "./sounds/abe_sale.mp3", label: "Abe saale!" },
    { file: "./sounds/aayein.mp3", label: "Aayein?!" },
    { file: "./sounds/jaldi_hato.mp3", label: "Jaldi waha se hato!" },
    { file: "./sounds/ruko_jara.mp3", label: "Ruko jara sabar karo!" },
  ],
  save: [
    { file: "./sounds/kya_baat.mp3", label: "Kya baat hai sir!" },
    { file: "./sounds/waah_scene.mp3", label: "Waah kya scene hai!" },
  ],
  magnet: [{ file: "./sounds/paisa.mp3", label: "Paisa hi paisa hoga!" }],
  jetpack: [{ file: "./sounds/system.mp3", label: "Systumm faad denge!" }],
  sneakers: [{ file: "./sounds/waah_scene.mp3", label: "Waah kya scene hai!" }],
  multiplier: [{ file: "./sounds/abhi_maza.mp3", label: "Abhi maza ayega na bhidu!" }],
  hoverboard: [
    { file: "./sounds/abhi_maza.mp3", label: "Abhi maza ayega na bhidu!" },
    { file: "./sounds/ruko_jara.mp3", label: "Ruko jara sabar karo!" },
  ],
  gameover: [
    { file: "./sounds/khatam_tata.mp3", label: "Khatam! Tata! Bye-bye! Gaya!" },
    { file: "./sounds/moye_moye.mp3", label: "Moye moye!" },
    { file: "./sounds/dhoom_tana.mp3", label: "Dhoom tana na na!" },
  ],
  newBest: [
    { file: "./sounds/waah_scene.mp3", label: "Waah kya scene hai!" },
    { file: "./sounds/kya_baat.mp3", label: "Kya baat hai sir!" },
  ],
} as const;

export type MemeCategory = keyof typeof MEME_CLIPS;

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
  private audioCache = new Map<string, HTMLAudioElement>();
  private currentMeme: HTMLAudioElement | null = null;
  private hornToggle = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem("gully_runner_muted_v1") === "1";
      this.voiceEnabled = localStorage.getItem("gully_runner_voice_v1") !== "0";
    } catch {
      this.muted = false;
      this.voiceEnabled = true;
    }
  }

  private getAudio(file: string): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    let el = this.audioCache.get(file);
    if (!el) {
      el = new Audio(file);
      el.preload = "auto";
      this.audioCache.set(file, el);
    }
    return el;
  }

  public preloadAll(): void {
    const files = new Set<string>();
    (Object.values(MEME_CLIPS) as readonly (readonly { file: string; label: string }[])[]).forEach((list) => {
      list.forEach((item) => files.add(item.file));
    });
    files.forEach((f) => this.getAudio(f));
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
      this.stopMeme();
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
    if (!this.voiceEnabled) this.stopMeme();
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
    this.preloadAll();
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return null;
    return this.ctx;
  }

  public stopMeme(): void {
    if (this.currentMeme) {
      try {
        this.currentMeme.pause();
        this.currentMeme.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentMeme = null;
    }
  }

  private playClip(file: string, volume = 0.88): void {
    if (this.muted || !this.voiceEnabled) return;
    const el = this.getAudio(file);
    if (!el) return;
    try {
      // Stop previous meme clip cleanly so voices never overlap muddily
      this.stopMeme();
      el.currentTime = 0;
      el.volume = volume;
      this.currentMeme = el;
      const p = el.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    } catch {
      // ignore playback restriction errors
    }
  }

  public speakMeme(category: MemeCategory, customText?: string): string {
    const list: readonly { readonly file: string; readonly label: string }[] = MEME_CLIPS[category];
    const entry = pick(list);
    this.playClip(entry.file, category === "gameover" ? 0.95 : 0.85);
    return customText ?? entry.label;
  }

  // Real Indian Bus/Truck Horn MP3 (alternates with Jaldi Waha Se Hato!)
  public playIndianHorn(): string {
    const useHorn = this.hornToggle % 3 !== 2;
    this.hornToggle += 1;
    const entry = useHorn ? MEME_CLIPS.horn[0] : MEME_CLIPS.horn[1];
    if (!this.muted) {
      const el = this.getAudio(entry.file);
      if (el) {
        try {
          el.currentTime = 0;
          el.volume = 0.9;
          if (!useHorn) {
            this.stopMeme();
            this.currentMeme = el;
          }
          el.play().catch(() => {});
        } catch {
          // ignore
        }
      }
    }
    return entry.label;
  }

  // Instant ascending ₹ coin bell ding (Web Audio API for zero-latency streaks)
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

    const scale = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5, 3];
    const baseFreq = 680 * scale[this.coinStreak % scale.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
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
      gain.gain.linearRampToValueAtTime(0.04, now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    }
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
    gain.gain.linearRampToValueAtTime(0.095, now + 0.015);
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
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPowerUp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 493.88, 554.37, 659.25, 739.99, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playHoverboardStart(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.32);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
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
      const t = now + idx * 0.035;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playStumble(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = "sawtooth";
    thud.frequency.setValueAtTime(150, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    tGain.gain.setValueAtTime(0.11, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.2);

    const w = ctx.createOscillator();
    const wGain = ctx.createGain();
    w.type = "sine";
    w.frequency.setValueAtTime(2400, now + 0.04);
    w.frequency.setValueAtTime(2150, now + 0.09);
    wGain.gain.setValueAtTime(0.04, now + 0.04);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    w.connect(wGain);
    wGain.connect(ctx.destination);
    w.start(now + 0.04);
    w.stop(now + 0.24);
  }

  // Crash plays crisp impact thud + real original meme MP3 clip (Khatam Tata / Moye Moye / Dhoom Tana!)
  public playMemeCrash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const g = ctx.createGain();
    thud.type = "sawtooth";
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.28);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thud.connect(g);
    g.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.32);
  }

  public playCheckpoint(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  // Subtle background Dhol Keherwa groove (kept gentle so meme MP3s punch right through!)
  public startGroove(): void {
    if (this.grooveTimer !== null || this.muted) return;
    const low = [1, 0, 0, 0, 0, 0, 1, 0];
    const mid = [0, 1, 0, 0, 0, 1, 0, 1];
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
        dhol.frequency.setValueAtTime(138, now);
        dhol.frequency.exponentialRampToValueAtTime(62, now + 0.13);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        dhol.connect(g);
        g.connect(ctx.destination);
        dhol.start(now);
        dhol.stop(now + 0.18);
      }

      if (mid[step]) {
        const slap = ctx.createOscillator();
        const g = ctx.createGain();
        slap.type = "triangle";
        slap.frequency.setValueAtTime(270, now);
        slap.frequency.exponentialRampToValueAtTime(145, now + 0.07);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.025, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        slap.connect(g);
        g.connect(ctx.destination);
        slap.start(now);
        slap.stop(now + 0.09);
      }

      this.grooveStep += 1;
    }, 162);
  }

  public stopGroove(): void {
    if (this.grooveTimer !== null) {
      window.clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }
}

export const memeAudio = new IndianMemeAudioEngine();
