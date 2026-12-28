export type GameMode = "home" | "playing" | "paused" | "gameover";

export type PowerUpType = "magnet" | "jetpack" | "sneakers" | "multiplier" | "hoverboard";

export interface RoadCheckpoint {
  id: string;
  code: string;
  label: string;
  sublabel: string;
  distance: number;
  color: string;
  memeLine: string;
}

export const ROAD_CHECKPOINTS: RoadCheckpoint[] = [
  {
    id: "chai",
    code: "STOP 01",
    label: "CHAI TAPRI",
    sublabel: "Cutting Chai · ₹10 Only",
    distance: 110,
    color: "#ff9f1c",
    memeLine: "Ek cutting chai aur bhaiya!",
  },
  {
    id: "howrah",
    code: "STOP 02",
    label: "HOWRAH BRIDGE",
    sublabel: "Kolkata Express Line",
    distance: 280,
    color: "#2ec4b6",
    memeLine: "Dada, side diye jaan!",
  },
  {
    id: "silkboard",
    code: "STOP 03",
    label: "SILK BOARD",
    sublabel: "Traffic Jam Cleared! +150",
    distance: 480,
    color: "#ff595e",
    memeLine: "Silk Board paar ho gaya miracle!",
  },
  {
    id: "dadar",
    code: "STOP 04",
    label: "DADAR CHOWK",
    sublabel: "Vada Pav Pitstop",
    distance: 720,
    color: "#ffd60a",
    memeLine: "Bantai, bhaag tez!",
  },
  {
    id: "cp",
    code: "STOP 05",
    label: "CONNAUGHT PLACE",
    sublabel: "Sharma Ji Ke Bete Se Aage!",
    distance: 980,
    color: "#00b4d8",
    memeLine: "Sharma ji dekho zara!",
  },
  {
    id: "highway",
    code: "STOP 06",
    label: "NH-44 EXPRESS",
    sublabel: "Full Speed · Horn OK Please",
    distance: 1280,
    color: "#22c55e",
    memeLine: "System phaadh denge!",
  },
];

export interface ActivePowerUp {
  type: Exclude<PowerUpType, "hoverboard">;
  remaining: number;
  duration: number;
}

export interface HudToast {
  id: number;
  title: string;
  subtitle?: string;
  accent: string;
  memeTag?: string;
}

export interface GameHudState {
  mode: GameMode;
  score: number;
  highScore: number;
  isNewBest: boolean;
  coins: number;
  totalCoins: number;
  distance: number;
  speed: number;
  multiplier: number;
  hoverboards: number;
  hoverboardActive: boolean;
  hoverboardRemaining: number;
  hoverboardDuration: number;
  activePowerUps: ActivePowerUp[];
  unlockedStops: string[];
  chaserDanger: boolean;
  toast: HudToast | null;
  deathReason: string | null;
  memeQuote: string | null;
  muted: boolean;
  voiceEnabled: boolean;
  nightMode: boolean;
  webglReady: boolean;
}

export const LANE_WIDTH = 3.25;
export const LANE_X = [-LANE_WIDTH, 0, LANE_WIDTH] as const;

export const VEHICLE_HEIGHT_LARGE = 3.15; // Bus & Highway Truck (surfable!)
export const VEHICLE_HEIGHT_AUTO = 2.05;
export const VEHICLE_WIDTH = 2.55;
export const VEHICLE_LENGTH_LARGE = 12.8;
export const VEHICLE_LENGTH_SMALL = 5.4;
export const RAMP_LENGTH = 5.2;

export const HOVERBOARD_DURATION = 12;
export const POWERUP_DURATIONS: Record<Exclude<PowerUpType, "hoverboard">, number> = {
  magnet: 11,
  jetpack: 8.5,
  sneakers: 12,
  multiplier: 12,
};

export const STORAGE_KEYS = {
  highScore: "gully_runner_highscore_v1",
  totalCoins: "gully_runner_coins_v1",
  muted: "gully_runner_muted_v1",
  voice: "gully_runner_voice_v1",
  stops: "gully_runner_stops_v1",
} as const;
