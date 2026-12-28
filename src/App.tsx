import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crown,
  Flame,
  Magnet,
  MapPin,
  Megaphone,
  MessageSquare,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { GullyRunnerEngine } from "./game/engine";
import { GameHudState, HOVERBOARD_DURATION, ROAD_CHECKPOINTS } from "./game/types";

const INITIAL_HUD: GameHudState = {
  mode: "home",
  score: 0,
  highScore: 0,
  isNewBest: false,
  coins: 0,
  totalCoins: 0,
  distance: 0,
  speed: 68,
  multiplier: 1,
  hoverboards: 3,
  hoverboardActive: false,
  hoverboardRemaining: 0,
  hoverboardDuration: HOVERBOARD_DURATION,
  activePowerUps: [],
  unlockedStops: [],
  chaserDanger: false,
  toast: null,
  deathReason: null,
  memeQuote: null,
  muted: false,
  voiceEnabled: true,
  nightMode: false,
  webglReady: true,
};

const PU_META = {
  magnet: { label: "CHUMBAK", color: "#ff3366", Icon: Magnet },
  jetpack: { label: "ROCKET", color: "#ff6b35", Icon: Flame },
  sneakers: { label: "BOOTS", color: "#0ea5e9", Icon: Zap },
  multiplier: { label: "CHAI 2×", color: "#ffd60a", Icon: Sparkles },
} as const;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GullyRunnerEngine | null>(null);
  const [hud, setHud] = useState<GameHudState>(INITIAL_HUD);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new GullyRunnerEngine(el, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const iconBtn: React.CSSProperties = {
    width: 44,
    height: 44,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      {/* Live 3D Indian Roads Canvas */}
      <div
        ref={mountRef}
        style={{
          position: "fixed",
          inset: 0,
          background: hud.nightMode
            ? "linear-gradient(180deg, #0b132b 0%, #1c2541 65%, #ff9f1c 100%)"
            : "linear-gradient(180deg, #1c92d2 0%, #67c7f5 55%, #ffbd69 100%)",
        }}
      />

      {/* Danger pulse when Traffic Police & Sheru are right behind */}
      {hud.chaserDanger && hud.mode === "playing" && (
        <div
          className="animate-danger"
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 15,
            boxShadow: "inset 0 0 90px 18px rgba(230, 57, 70, 0.58)",
          }}
        />
      )}

      {/* HOME SCREEN OVERLAY */}
      {hud.mode === "home" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 25,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "16px 20px 28px",
            pointerEvents: "none",
          }}
        >
          {/* Top Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div className="pill" style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", pointerEvents: "auto" }}>
              <span
                className="font-game"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  background: "#ffd60a",
                  border: "2px solid #141c2c",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                }}
              >
                ₹
              </span>
              <span className="font-game" style={{ fontSize: 18 }}>
                GULLY<span style={{ color: "#ff6b1a" }}>.RUN</span>
              </span>
            </div>

            <div style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
              <div className="pill font-mono" style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", fontSize: 12, fontWeight: 700 }}>
                <Crown size={14} color="#f59e0b" />
                {hud.highScore.toLocaleString()}
              </div>
              <button
                type="button"
                className="pill"
                style={{ ...iconBtn, opacity: hud.voiceEnabled ? 1 : 0.55 }}
                onClick={() => engineRef.current?.toggleVoice()}
                title={hud.voiceEnabled ? "Mute Hindi/Meme Voice" : "Enable Hindi/Meme Voice"}
              >
                <MessageSquare size={18} color={hud.voiceEnabled ? "#ff6b1a" : "#475569"} />
              </button>
              <button
                type="button"
                className="pill"
                style={iconBtn}
                onClick={() => engineRef.current?.toggleMute()}
                title={hud.muted ? "Unmute Audio" : "Mute Audio"}
              >
                {hud.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button
                type="button"
                className="pill"
                style={iconBtn}
                onClick={() => engineRef.current?.toggleNightMode()}
                title="Toggle Day / Diwali Night"
              >
                {hud.nightMode ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} />}
              </button>
            </div>
          </div>

          {/* Upper Sky Hero Title Lockup */}
          <div style={{ textAlign: "center", marginBottom: "auto", marginTop: 22 }}>
            <span
              className="pill font-mono"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 14px",
                background: "#ffd60a",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              🇮🇳 NH-44 · HORN OK PLEASE EDITION
            </span>

            <h1
              className="font-game stroke-title"
              style={{
                marginTop: 12,
                fontSize: "clamp(3.2rem, 9vw, 5.8rem)",
                lineHeight: 0.94,
                color: "#ffffff",
              }}
            >
              GULLY <span style={{ color: "#ffd60a" }}>RUNNER</span>
            </h1>

            <p
              className="pill"
              style={{
                display: "inline-block",
                marginTop: 12,
                padding: "8px 18px",
                fontSize: "clamp(0.85rem, 2.2vw, 1.05rem)",
                fontWeight: 700,
              }}
            >
              Dodge Autos, BEST Buses &amp; Horn OK Trucks · Collect ₹ &amp; Escape Mama!
            </p>

            <div style={{ marginTop: 22, display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap", pointerEvents: "auto" }}>
              <button
                type="button"
                className="btn-play font-game animate-bounce-soft"
                onClick={() => engineRef.current?.startRun()}
                style={{ padding: "14px 36px", fontSize: 22, display: "inline-flex", alignItems: "center", gap: 10 }}
              >
                <Play size={22} fill="currentColor" />
                CHALO PLAY!
              </button>
              <button
                type="button"
                className="btn-gold font-game"
                onClick={() => engineRef.current?.honkHorn()}
                style={{ padding: "14px 22px", fontSize: 17, display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                <Megaphone size={19} />
                HORN [F]
              </button>
            </div>
          </div>

          {/* Bottom hint & credit */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div className="pill font-mono" style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700 }}>
              Built by{" "}
              <a
                href="https://github.com/Sayan108/my-digital-canvas"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#ff6b1a", pointerEvents: "auto", textDecoration: "none" }}
              >
                Sayan Dey
              </a>
            </div>
            <div className="pill font-mono" style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700 }}>
              TOTAL BANK: ₹{hud.totalCoins.toLocaleString()} · STOPS {hud.unlockedStops.length}/{ROAD_CHECKPOINTS.length}
            </div>
          </div>
        </div>
      )}

      {/* LIVE GAMEPLAY HUD */}
      {hud.mode !== "home" && (
        <div className="hud-layer">
          <div className="hud-top">
            {/* Left controls & power-up bars */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
                <button
                  type="button"
                  className="btn-gold"
                  style={iconBtn}
                  onClick={() => (hud.mode === "paused" ? engineRef.current?.resume() : engineRef.current?.pause())}
                  aria-label="Pause"
                >
                  {hud.mode === "paused" ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
                </button>
                <button
                  type="button"
                  className="pill"
                  style={iconBtn}
                  onClick={() => engineRef.current?.toggleMute()}
                  aria-label="Toggle Sound"
                >
                  {hud.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <button
                  type="button"
                  className="btn-saffron font-game"
                  style={{ height: 44, padding: "0 14px", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() => engineRef.current?.honkHorn()}
                  title="Honk Indian Truck Horn (F)"
                >
                  <Megaphone size={16} />
                  HORN
                </button>
              </div>

              {hud.hoverboardActive && (
                <div className="pill" style={{ width: 170, padding: "6px 10px", display: "flex", alignItems: "center", gap: 8 }}>
                  <Shield size={16} color="#0e9f9a" />
                  <div style={{ flex: 1 }}>
                    <div className="font-mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 9, fontWeight: 700 }}>
                      <span>CHETAK</span>
                      <span>{hud.hoverboardRemaining.toFixed(1)}s</span>
                    </div>
                    <div style={{ height: 7, background: "#e2e8f0", borderRadius: 99, border: "1.5px solid #141c2c", marginTop: 2, overflow: "hidden" }}>
                      <div style={{ width: `${(hud.hoverboardRemaining / hud.hoverboardDuration) * 100}%`, height: "100%", background: "#2ec4b6" }} />
                    </div>
                  </div>
                </div>
              )}

              {hud.activePowerUps.map((pu) => {
                const meta = PU_META[pu.type];
                const Icon = meta.Icon;
                return (
                  <div key={pu.type} className="pill" style={{ width: 170, padding: "6px 10px", display: "flex", alignItems: "center", gap: 8 }}>
                    <Icon size={16} color={meta.color} />
                    <div style={{ flex: 1 }}>
                      <div className="font-mono" style={{ display: "flex", justifyContent: "space-between", fontSize: 9, fontWeight: 700 }}>
                        <span>{meta.label}</span>
                        <span>{pu.remaining.toFixed(1)}s</span>
                      </div>
                      <div style={{ height: 7, background: "#e2e8f0", borderRadius: 99, border: "1.5px solid #141c2c", marginTop: 2, overflow: "hidden" }}>
                        <div style={{ width: `${(pu.remaining / pu.duration) * 100}%`, height: "100%", background: meta.color }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right score & ₹ counter */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="btn-gold font-game" style={{ padding: "6px 10px", fontSize: 15 }}>
                  ×{hud.multiplier}
                </span>
                <div className="pill" style={{ padding: "6px 14px", textAlign: "right" }}>
                  <div className="font-game" style={{ fontSize: "clamp(1.3rem, 4vw, 1.9rem)", lineHeight: 1 }}>
                    {String(hud.score).padStart(6, "0")}
                  </div>
                  <div className="font-mono" style={{ fontSize: 10, fontWeight: 700, color: "#475569", marginTop: 2 }}>
                    {hud.distance}M · {hud.speed} KM/H
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <div className="pill font-mono" style={{ padding: "5px 10px", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Crown size={13} color="#f59e0b" />
                  {hud.highScore.toLocaleString()}
                </div>
                <div className="pill font-game" style={{ padding: "4px 12px", fontSize: 17, display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "#d97706" }}>₹</span>
                  {hud.coins}
                </div>
              </div>
            </div>
          </div>

          {/* Meme Caption / Checkpoint Toast */}
          {hud.toast && hud.mode === "playing" && (
            <div
              key={hud.toast.id}
              className="animate-toast"
              style={{
                position: "absolute",
                left: "50%",
                top: 84,
                zIndex: 30,
                background: "#fffdf5",
                border: "3px solid #141c2c",
                boxShadow: "0 5px 0 #141c2c",
                borderRadius: 16,
                padding: "8px 16px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                maxWidth: "90vw",
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: hud.toast.accent,
                  border: "2px solid #141c2c",
                  flexShrink: 0,
                }}
              />
              <div>
                <div className="font-game" style={{ fontSize: 16, lineHeight: 1.1 }}>
                  {hud.toast.title}
                </div>
                {hud.toast.subtitle && (
                  <div className="font-mono" style={{ fontSize: 10, fontWeight: 700, color: "#475569" }}>
                    “{hud.toast.subtitle}”
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom Controls */}
          {hud.mode === "playing" && (
            <div className="hud-bottom">
              <div style={{ display: "flex", flexDirection: "column", gap: 8, pointerEvents: "auto" }}>
                <div className="pill font-mono" style={{ padding: "5px 10px", fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5, width: "fit-content" }}>
                  <MapPin size={12} color="#ff6b1a" />
                  STOPS {hud.unlockedStops.length}/{ROAD_CHECKPOINTS.length}
                </div>
                <button
                  type="button"
                  className={hud.hoverboardActive ? "pill font-game" : "btn-teal font-game"}
                  disabled={hud.hoverboards <= 0 || hud.hoverboardActive}
                  onClick={() => engineRef.current?.activateHoverboard()}
                  style={{ padding: "10px 16px", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <Shield size={17} />
                  {hud.hoverboardActive ? "SURFING" : `CHETAK ×${hud.hoverboards} [B]`}
                </button>
              </div>

              <div className="pill key-hints">
                <span className="kbd">A/D</span> Lane
                <span className="kbd">W/Space</span> Jump
                <span className="kbd">S</span> Roll
                <span className="kbd">F</span> Horn
                <span className="kbd">B</span> Board
              </div>

              <div className="mobile-pad">
                <button type="button" className="pill" style={iconBtn} onClick={() => engineRef.current?.triggerJump()} aria-label="Jump">
                  <ArrowUp size={20} />
                </button>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="pill" style={iconBtn} onClick={() => engineRef.current?.triggerLeft()} aria-label="Left">
                    <ArrowLeft size={20} />
                  </button>
                  <button type="button" className="pill" style={iconBtn} onClick={() => engineRef.current?.triggerRoll()} aria-label="Roll">
                    <ArrowDown size={20} />
                  </button>
                  <button type="button" className="pill" style={iconBtn} onClick={() => engineRef.current?.triggerRight()} aria-label="Right">
                    <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE MODAL */}
          {hud.mode === "paused" && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(11,19,43,0.58)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, pointerEvents: "auto" }}>
              <div className="card" style={{ width: "100%", maxWidth: 360, padding: 26, textAlign: "center" }}>
                <span className="pill font-mono" style={{ padding: "4px 12px", background: "#ffd60a", fontSize: 11, fontWeight: 700 }}>
                  CHAI BREAK · {hud.distance}M
                </span>
                <h2 className="font-game" style={{ fontSize: 38, marginTop: 12 }}>PAUSED</h2>
                <p className="font-mono" style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                  Score {hud.score.toLocaleString()} · ₹{hud.coins}
                </p>
                <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 10 }}>
                  <button type="button" className="btn-play font-game" style={{ height: 48, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => engineRef.current?.resume()}>
                    <Play size={18} fill="currentColor" /> RESUME
                  </button>
                  <button type="button" className="btn-gold font-game" style={{ height: 44, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => engineRef.current?.startRun()}>
                    <RotateCcw size={16} /> RESTART
                  </button>
                  <button type="button" className="pill font-game" style={{ height: 44, fontSize: 14, cursor: "pointer" }} onClick={() => engineRef.current?.returnHome()}>
                    HOME
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER MODAL */}
          {hud.mode === "gameover" && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(11,19,43,0.68)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, pointerEvents: "auto" }}>
              <div className="card" style={{ width: "100%", maxWidth: 420, overflow: "hidden", textAlign: "center" }}>
                <div className="hazard-bar" />
                <div style={{ padding: 24 }}>
                  <span
                    className="font-mono"
                    style={{
                      display: "inline-block",
                      background: "#e63946",
                      color: "#fff",
                      border: "2px solid #141c2c",
                      borderRadius: 99,
                      padding: "4px 12px",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {hud.deathReason || "CHALLAN KAT GAYA!"}
                  </span>

                  <h2 className="font-game" style={{ fontSize: 38, marginTop: 12, lineHeight: 1.05 }}>
                    {hud.isNewBest ? "SHARMA JI PROUD!" : "KHATAM! TATA!"}
                  </h2>
                  {hud.memeQuote && (
                    <p className="font-mono" style={{ fontSize: 12, fontWeight: 700, color: "#ff6b1a", marginTop: 6 }}>
                      “{hud.memeQuote}”
                    </p>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 18 }}>
                    <div className="pill" style={{ padding: 10 }}>
                      <Trophy size={16} color="#f59e0b" />
                      <div className="font-game" style={{ fontSize: 20 }}>{hud.score.toLocaleString()}</div>
                      <div className="font-mono" style={{ fontSize: 9, color: "#64748b" }}>SCORE</div>
                    </div>
                    <div className="pill" style={{ padding: 10 }}>
                      <div className="font-game" style={{ fontSize: 20, color: "#d97706" }}>₹{hud.coins}</div>
                      <div className="font-mono" style={{ fontSize: 9, color: "#64748b", marginTop: 14 }}>RUPEES</div>
                    </div>
                    <div className="pill" style={{ padding: 10 }}>
                      <MapPin size={16} color="#0e9f9a" />
                      <div className="font-game" style={{ fontSize: 20 }}>{hud.distance}m</div>
                      <div className="font-mono" style={{ fontSize: 9, color: "#64748b" }}>DISTANCE</div>
                    </div>
                  </div>

                  <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 10 }}>
                    <button
                      type="button"
                      className="btn-play font-game"
                      style={{ height: 50, fontSize: 19, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                      onClick={() => engineRef.current?.startRun()}
                    >
                      <RotateCcw size={18} />
                      PHIR SE BHAAG!
                    </button>
                    <button
                      type="button"
                      className="btn-gold font-game"
                      style={{ height: 42, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                      onClick={() => engineRef.current?.returnHome()}
                    >
                      MAIN ROAD
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
