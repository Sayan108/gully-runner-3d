import * as THREE from "three";
import {
  ActivePowerUp,
  GameHudState,
  GameMode,
  HOVERBOARD_DURATION,
  HudToast,
  LANE_X,
  POWERUP_DURATIONS,
  PowerUpType,
  RAMP_LENGTH,
  ROAD_CHECKPOINTS,
  STORAGE_KEYS,
  VEHICLE_HEIGHT_AUTO,
  VEHICLE_HEIGHT_LARGE,
  VEHICLE_LENGTH_LARGE,
  VEHICLE_LENGTH_SMALL,
  VEHICLE_WIDTH,
} from "./types";
import {
  CHUNK_LENGTH,
  ChaserRig,
  createAutoRickshawMesh,
  createIndianBusMesh,
  createIndianTruckMesh,
  createPoliceAndDog,
  createPoliceBarrierMesh,
  createPowerUpMesh,
  createRoadCheckpointArch,
  createRoadChunk,
  createRupeeCoinMesh,
  createRunner,
  createTaxiMesh,
  RunnerRig,
} from "./assets";
import { IndianRoadTextures } from "./textures";
import { memeAudio, MemeCategory } from "./audio";

interface ObstacleEntity {
  id: number;
  kind: "truck" | "bus" | "auto" | "taxi" | "barrier_low" | "barrier_high" | "barrier_double";
  lane: number;
  z: number;
  length: number;
  height: number;
  width: number;
  hasRamp: boolean;
  movingSpeed: number;
  surfable: boolean;
  mesh: THREE.Group;
  stumbled?: boolean;
}

interface CoinEntity {
  mesh: THREE.Mesh;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  magnetized: boolean;
}

interface PowerUpEntity {
  mesh: THREE.Group;
  type: PowerUpType;
  lane: number;
  y: number;
  z: number;
  collected: boolean;
}

interface ArchEntity {
  mesh: THREE.Group;
  stopId: string;
  z: number;
  passed: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
}

const GRAVITY = 42;
const BASE_JUMP_VEL = 15.8;
const SUPER_JUMP_VEL = 21.8;
const FAST_DROP_VEL = -32;
const ROLL_DURATION = 0.68;
const JETPACK_HEIGHT = 6.2;
const NUM_CHUNKS = 8;

export class GullyRunnerEngine {
  private container: HTMLElement;
  private onHudUpdate: (state: GameHudState) => void;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: IndianRoadTextures;
  private skyMesh: THREE.Mesh;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private runner: RunnerRig;
  private chaser: ChaserRig;
  private chunks: THREE.Group[] = [];
  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private powerUps: PowerUpEntity[] = [];
  private arches: ArchEntity[] = [];
  private particles: Particle[] = [];

  private particleGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  private nextEntityId = 1;
  private spawnedUntilZ = -48;
  private nextCheckpointIdx = 0;

  private mode: GameMode = "home";
  private nightMode = false;
  private webglReady = false;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private lastHudPush = 0;
  private toastSeq = 1;
  private toast: HudToast | null = null;
  private toastTimer = 0;
  private memeQuote: string | null = null;

  private targetLane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private groundY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private rollTimer = 0;
  private laneLean = 0;
  private runCycle = 0;

  private speed = 21.5;
  private distance = 0;
  private score = 0;
  private coinsRun = 0;
  private totalCoins = 0;
  private highScore = 0;
  private isNewBest = false;
  private deathReason: string | null = null;

  private stumbleTimer = 0;
  private invulnTimer = 0;
  private chaserZ = 5.2;
  private chaserX = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitStopTimer = 0;

  private hoverboards = 3;
  private hoverboardTimer = 0;
  private magnetTimer = 0;
  private jetpackTimer = 0;
  private sneakersTimer = 0;
  private multiplierTimer = 0;
  private unlockedStops = new Set<string>();

  private camX = 0;
  private camY = 5.2;
  private camZ = 9.0;
  private camLookY = 2.0;

  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;
  private lastTapTime = 0;
  private lastSpaceTime = 0;
  private resizeObserver: ResizeObserver | null = null;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (state: GameHudState) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    try {
      this.highScore = Number(localStorage.getItem(STORAGE_KEYS.highScore) || 0) || 0;
      this.totalCoins = Number(localStorage.getItem(STORAGE_KEYS.totalCoins) || 0) || 0;
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.stops) || "[]");
      if (Array.isArray(saved)) saved.forEach((s) => this.unlockedStops.add(String(s)));
    } catch {
      // ignore
    }

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog("#ffdc9e", 42, 165);

    this.camera = new THREE.PerspectiveCamera(58, 1, 0.2, 260);
    this.camera.position.set(0, 5.2, 9.0);

    this.textures = new IndianRoadTextures();

    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(210, 24, 16),
      new THREE.MeshBasicMaterial({ map: this.textures.skyDay, side: THREE.BackSide, fog: false }),
    );
    this.scene.add(this.skyMesh);

    this.hemiLight = new THREE.HemisphereLight("#fff1d0", "#6b5a46", 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight("#ffe8b6", 1.85);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 110;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight("#ff9f1c", 0.55);
    this.rimLight.position.set(-18, 12, -28);
    this.scene.add(this.rimLight);

    this.runner = createRunner();
    this.scene.add(this.runner.root);

    this.chaser = createPoliceAndDog();
    this.chaser.root.position.set(0, 0, this.chaserZ);
    this.scene.add(this.chaser.root);

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.domElement.style.display = "block";
      this.renderer.domElement.style.width = "100%";
      this.renderer.domElement.style.height = "100%";
      this.renderer.domElement.style.touchAction = "none";
      this.container.appendChild(this.renderer.domElement);
      this.webglReady = true;
    } catch {
      this.webglReady = false;
      this.renderer = null;
    }

    this.rebuildRoadChunks();
    this.seedWorld();
    this.handleResize();
    this.bindEvents();
    this.pushHud(true);

    if (this.webglReady) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public toggleNightMode(): void {
    this.nightMode = !this.nightMode;
    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    skyMat.map = this.nightMode ? this.textures.skyNight : this.textures.skyDay;
    skyMat.needsUpdate = true;
    if (this.nightMode) {
      this.scene.fog = new THREE.Fog("#1f213a", 36, 148);
      this.hemiLight.color.set("#ff9f1c");
      this.hemiLight.intensity = 0.65;
      this.sunLight.color.set("#ffd166");
      this.sunLight.intensity = 0.9;
      this.rimLight.color.set("#00f5ff");
      this.rimLight.intensity = 0.85;
    } else {
      this.scene.fog = new THREE.Fog("#ffdc9e", 42, 165);
      this.hemiLight.color.set("#fff1d0");
      this.hemiLight.intensity = 1.15;
      this.sunLight.color.set("#ffe8b6");
      this.sunLight.intensity = 1.85;
      this.rimLight.color.set("#ff9f1c");
      this.rimLight.intensity = 0.55;
    }
    this.rebuildRoadChunks();
    this.pushHud(true);
  }

  public toggleMute(): void {
    memeAudio.unlock();
    const muted = memeAudio.toggleMute();
    if (!muted && this.mode === "playing") memeAudio.startGroove();
    this.pushHud(true);
  }

  public toggleVoice(): void {
    memeAudio.unlock();
    memeAudio.toggleVoice();
    this.pushHud(true);
  }

  public honkHorn(): void {
    memeAudio.unlock();
    const line = memeAudio.playIndianHorn();
    this.showToast("HORN OK PLEASE!", line, "#ffd60a", "🔊 PAA-PAA-PAAN!");
    this.spawnBurst(this.playerX, this.playerY + 1.8, -0.6, "#ffd60a", 8);
    this.pushHud(true);
  }

  public startRun(): void {
    memeAudio.unlock();
    this.clearDynamic();
    this.mode = "playing";
    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.rollTimer = 0;
    this.laneLean = 0;
    this.speed = 21.5;
    this.distance = 0;
    this.score = 0;
    this.coinsRun = 0;
    this.isNewBest = false;
    this.deathReason = null;
    this.memeQuote = null;
    this.hoverboards = 3;
    this.hoverboardTimer = 0;
    this.magnetTimer = 0;
    this.jetpackTimer = 0;
    this.sneakersTimer = 0;
    this.multiplierTimer = 0;
    this.stumbleTimer = 4.6;
    this.invulnTimer = 0.6;
    this.chaserZ = 5.2;
    this.chaserX = 0;
    this.nextCheckpointIdx = 0;
    this.spawnedUntilZ = -34;
    this.runner.hoverboard.visible = false;
    this.runner.jetpack.visible = false;

    this.spawnCoinLine(1, -14, 6, 2.2, 0.9);
    this.seedWorld();
    memeAudio.playPowerUp();
    const line = memeAudio.speakMeme("start");
    if (!memeAudio.isMuted()) memeAudio.startGroove();
    this.showToast("CHALO BHAI!", line, "#ffd60a", "START");
    this.pushHud(true);
  }

  public pause(): void {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    memeAudio.stopGroove();
    this.pushHud(true);
  }

  public resume(): void {
    if (this.mode !== "paused") return;
    memeAudio.unlock();
    this.mode = "playing";
    this.lastTime = performance.now();
    if (!memeAudio.isMuted()) memeAudio.startGroove();
    this.pushHud(true);
  }

  public returnHome(): void {
    memeAudio.stopGroove();
    this.mode = "home";
    this.deathReason = null;
    this.hoverboardTimer = 0;
    this.magnetTimer = 0;
    this.jetpackTimer = 0;
    this.sneakersTimer = 0;
    this.multiplierTimer = 0;
    this.stumbleTimer = 0;
    this.clearDynamic();
    this.spawnedUntilZ = -26;
    this.nextCheckpointIdx = 0;
    this.speed = 18;
    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.runner.hoverboard.visible = false;
    this.runner.jetpack.visible = false;
    this.seedWorld();
    this.pushHud(true);
  }

  public activateHoverboard(): void {
    if (this.mode !== "playing" || this.hoverboardTimer > 0 || this.hoverboards <= 0 || this.jetpackTimer > 0) return;
    memeAudio.unlock();
    this.hoverboards -= 1;
    this.hoverboardTimer = HOVERBOARD_DURATION;
    this.runner.hoverboard.visible = true;
    memeAudio.playHoverboardStart();
    const line = memeAudio.speakMeme("hoverboard");
    this.spawnBurst(this.playerX, this.playerY + 0.5, 0, "#2ec4b6", 16);
    this.showToast("CHETAK BOARD!", line, "#2ec4b6", "SHIELD ON");
    this.pushHud(true);
  }

  public triggerLeft(): void {
    if (this.mode !== "playing") return;
    memeAudio.unlock();
    if (this.targetLane > 0) {
      this.targetLane -= 1;
      this.laneLean = -1;
      memeAudio.playLaneTring();
    }
  }

  public triggerRight(): void {
    if (this.mode !== "playing") return;
    memeAudio.unlock();
    if (this.targetLane < 2) {
      this.targetLane += 1;
      this.laneLean = 1;
      memeAudio.playLaneTring();
    }
  }

  public triggerJump(): void {
    if (this.mode !== "playing" || this.jetpackTimer > 0) return;
    memeAudio.unlock();
    this.jumpBufferTimer = 0.16;
    if (this.isGrounded || this.coyoteTimer > 0) this.executeJump();
  }

  public triggerRoll(): void {
    if (this.mode !== "playing" || this.jetpackTimer > 0) return;
    memeAudio.unlock();
    this.rollTimer = ROLL_DURATION;
    if (!this.isGrounded && this.playerY > this.groundY + 0.25) {
      this.playerVy = Math.min(this.playerVy, FAST_DROP_VEL);
    }
    memeAudio.playRoll();
    this.spawnBurst(this.playerX, this.playerY + 0.35, 0, "#d1d5db", 6);
  }

  public dispose(): void {
    this.disposed = true;
    memeAudio.stopGroove();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.unbindEvents();
    this.resizeObserver?.disconnect();
    this.clearDynamic();
    this.chunks.forEach((c) => this.scene.remove(c));
    this.textures.dispose();
    this.particleGeo.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }

  private rebuildRoadChunks(): void {
    this.chunks.forEach((c) => this.scene.remove(c));
    this.chunks = [];
    for (let i = 0; i < NUM_CHUNKS; i++) {
      const chunk = createRoadChunk(this.textures, i, this.nightMode);
      chunk.position.z = 16 - i * CHUNK_LENGTH;
      this.scene.add(chunk);
      this.chunks.push(chunk);
    }
  }

  private clearDynamic(): void {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.obstacles = [];
    this.coins.forEach((c) => this.scene.remove(c.mesh));
    this.coins = [];
    this.powerUps.forEach((p) => this.scene.remove(p.mesh));
    this.powerUps = [];
    this.arches.forEach((a) => this.scene.remove(a.mesh));
    this.arches = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
  }

  private seedWorld(): void {
    let guard = 0;
    while (this.spawnedUntilZ > -185 && guard < 20) {
      this.spawnNextPattern();
      guard += 1;
    }
  }

  private spawnNextPattern(): void {
    const startZ = this.spawnedUntilZ;

    if (this.mode === "playing" && this.nextCheckpointIdx < ROAD_CHECKPOINTS.length) {
      const cp = ROAD_CHECKPOINTS[this.nextCheckpointIdx];
      const worldZNeeded = -(cp.distance - this.distance);
      if (startZ <= worldZNeeded + 24) {
        const mesh = createRoadCheckpointArch(cp);
        const zPos = startZ - 4;
        mesh.position.set(0, 0, zPos);
        this.scene.add(mesh);
        this.arches.push({ mesh, stopId: cp.id, z: zPos, passed: false });
        this.spawnCoinLine(1, zPos - 2, 5, 2.1, 0.9);
        this.nextCheckpointIdx += 1;
        this.spawnedUntilZ = zPos - 18;
        return;
      }
    }

    const r = Math.random();
    const isEasy = this.distance < 80;

    if (r < 0.25) {
      // Surfable "HORN OK PLEASE" Highway Truck or BEST Bus with ramp + coins!
      const rampLane = Math.floor(Math.random() * 3);
      const otherLane = (rampLane + 1 + Math.floor(Math.random() * 2)) % 3;
      const isTruck = Math.random() < 0.55;
      this.spawnLargeVehicle(rampLane, startZ - VEHICLE_LENGTH_LARGE / 2 - RAMP_LENGTH, isTruck ? "truck" : "bus", true, false);
      this.spawnCoinLine(rampLane, startZ - RAMP_LENGTH - 1.5, 5, 2.2, VEHICLE_HEIGHT_LARGE + 0.95);
      if (!isEasy) {
        this.spawnBarrier(otherLane, startZ - 8, "low");
        this.spawnCoinArc(otherLane, startZ - 4.5, 5, 1.8, 2.8);
      }
      if (Math.random() < 0.42) {
        this.spawnPowerUp(rampLane, startZ - VEHICLE_LENGTH_LARGE - RAMP_LENGTH + 3, VEHICLE_HEIGHT_LARGE + 1.25);
      }
      this.spawnedUntilZ = startZ - VEHICLE_LENGTH_LARGE - RAMP_LENGTH - 11;
    } else if (r < 0.5) {
      // Iconic Indian Traffic Mix: Auto-Rickshaw + Yellow Taxi + clear coin lane!
      const openLane = Math.floor(Math.random() * 3);
      const autoLane = (openLane + 1) % 3;
      const taxiLane = (openLane + 2) % 3;
      this.spawnSmallVehicle(autoLane, startZ - 8, "auto", !isEasy && Math.random() < 0.5);
      this.spawnSmallVehicle(taxiLane, startZ - 14, "taxi", false);
      this.spawnCoinLine(openLane, startZ - 3, 6, 2.1, 0.9);
      if (Math.random() < 0.35) {
        this.spawnPowerUp(openLane, startZ - 16, 1.25);
      }
      this.spawnedUntilZ = startZ - 22;
    } else if (r < 0.72) {
      // Police Barricade Hurdle & Roll gauntlet
      const safe = Math.floor(Math.random() * 3);
      const lowL = (safe + 1) % 3;
      const highL = (safe + 2) % 3;
      this.spawnBarrier(lowL, startZ - 6, "low");
      this.spawnCoinArc(lowL, startZ - 2.5, 5, 1.6, 2.75);
      this.spawnBarrier(highL, startZ - 12, "high");
      this.spawnCoinLine(highL, startZ - 8, 5, 2.0, 0.55);
      this.spawnCoinLine(safe, startZ - 3, 6, 2.2, 0.9);
      this.spawnedUntilZ = startZ - 24;
    } else if (r < 0.88 && !isEasy) {
      // Oncoming BEST Express Bus + Auto + clear lane!
      const busLane = Math.floor(Math.random() * 3);
      const barLane = (busLane + 1) % 3;
      const safeLane = (busLane + 2) % 3;
      this.spawnLargeVehicle(busLane, startZ - 26, "bus", false, true);
      this.spawnBarrier(barLane, startZ - 10, Math.random() < 0.5 ? "low" : "high");
      this.spawnCoinLine(safeLane, startZ - 3, 7, 2.2, 0.9);
      if (Math.random() < 0.35) this.spawnPowerUp(safeLane, startZ - 14, 1.25);
      this.spawnedUntilZ = startZ - 28;
    } else {
      // Highway Jam: Truck + Double Police Barrier + open lane
      const lA = Math.floor(Math.random() * 3);
      const lB = (lA + 1) % 3;
      const lC = (lA + 2) % 3;
      this.spawnLargeVehicle(lA, startZ - VEHICLE_LENGTH_LARGE / 2 - RAMP_LENGTH, "truck", true, false);
      this.spawnCoinLine(lA, startZ - RAMP_LENGTH - 1, 5, 2.2, VEHICLE_HEIGHT_LARGE + 0.95);
      this.spawnBarrier(lB, startZ - 6, "double");
      this.spawnCoinLine(lC, startZ - 2, 6, 2.1, 0.9);
      this.spawnedUntilZ = startZ - VEHICLE_LENGTH_LARGE - RAMP_LENGTH - 11;
    }
  }

  private spawnLargeVehicle(lane: number, z: number, kind: "truck" | "bus", withRamp: boolean, moving: boolean): void {
    const mesh =
      kind === "truck"
        ? createIndianTruckMesh(this.textures, withRamp)
        : createIndianBusMesh(this.textures, withRamp, moving);
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      id: this.nextEntityId++,
      kind,
      lane,
      z,
      length: VEHICLE_LENGTH_LARGE,
      height: VEHICLE_HEIGHT_LARGE,
      width: VEHICLE_WIDTH,
      hasRamp: withRamp,
      movingSpeed: moving ? 10 + Math.random() * 5 : 0,
      surfable: true,
      mesh,
    });
  }

  private spawnSmallVehicle(lane: number, z: number, kind: "auto" | "taxi", moving: boolean): void {
    const mesh = kind === "auto" ? createAutoRickshawMesh(moving) : createTaxiMesh();
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      id: this.nextEntityId++,
      kind,
      lane,
      z,
      length: kind === "auto" ? 3.5 : VEHICLE_LENGTH_SMALL,
      height: kind === "auto" ? VEHICLE_HEIGHT_AUTO : 1.85,
      width: kind === "auto" ? 2.0 : 2.2,
      hasRamp: false,
      movingSpeed: moving ? 8 + Math.random() * 4 : 0,
      surfable: false,
      mesh,
    });
  }

  private spawnBarrier(lane: number, z: number, kind: "low" | "high" | "double"): void {
    const mesh = createPoliceBarrierMesh(this.textures, kind);
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      id: this.nextEntityId++,
      kind: kind === "low" ? "barrier_low" : kind === "high" ? "barrier_high" : "barrier_double",
      lane,
      z,
      length: 0.7,
      height: kind === "low" ? 1.2 : 2.8,
      width: 2.35,
      hasRamp: false,
      movingSpeed: 0,
      surfable: false,
      mesh,
    });
  }

  private spawnCoinLine(lane: number, startZ: number, count: number, spacing: number, y: number): void {
    for (let i = 0; i < count; i++) {
      const z = startZ - i * spacing;
      const mesh = createRupeeCoinMesh();
      mesh.position.set(LANE_X[lane], y, z);
      this.scene.add(mesh);
      this.coins.push({ mesh, lane, x: LANE_X[lane], y, z, collected: false, magnetized: false });
    }
  }

  private spawnCoinArc(lane: number, startZ: number, count: number, spacing: number, peakY: number): void {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = 0.9 + Math.sin(t * Math.PI) * (peakY - 0.9);
      const z = startZ - i * spacing;
      const mesh = createRupeeCoinMesh();
      mesh.position.set(LANE_X[lane], y, z);
      this.scene.add(mesh);
      this.coins.push({ mesh, lane, x: LANE_X[lane], y, z, collected: false, magnetized: false });
    }
  }

  private spawnPowerUp(lane: number, z: number, y: number): void {
    const roll = Math.random();
    const type: PowerUpType =
      roll < 0.25 ? "magnet" : roll < 0.5 ? "multiplier" : roll < 0.72 ? "sneakers" : roll < 0.88 ? "jetpack" : "hoverboard";
    const mesh = createPowerUpMesh(type);
    mesh.position.set(LANE_X[lane], y, z);
    this.scene.add(mesh);
    this.powerUps.push({ mesh, type, lane, y, z, collected: false });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count = 10): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const s = 2.2 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * s,
        vy: 1.5 + Math.random() * 5.5,
        vz: Math.sin(a) * s - 1.5,
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.73,
        scale0: 0.55 + Math.random() * 0.85,
      });
    }
  }

  private showToast(title: string, subtitle: string, accent: string, memeTag?: string): void {
    this.toast = { id: this.toastSeq++, title, subtitle, accent, memeTag };
    this.toastTimer = 2.8;
  }

  private triggerMeme(cat: MemeCategory, title: string, accent: string, tag: string): void {
    const line = memeAudio.speakMeme(cat);
    this.showToast(title, line, accent, tag);
  }

  private executeJump(): void {
    const superJump = this.sneakersTimer > 0;
    this.playerVy = superJump ? SUPER_JUMP_VEL : BASE_JUMP_VEL;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.rollTimer = 0;
    memeAudio.playJump(superJump);
    this.spawnBurst(this.playerX, this.playerY + 0.15, 0, superJump ? "#38bdf8" : "#e5e7eb", 6);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.renderer?.render(this.scene, this.camera);
      return;
    }

    if (this.mode === "playing" || this.mode === "home") {
      this.update(dt);
    } else if (this.mode === "gameover") {
      this.updateParticles(dt);
      this.elapsed += dt;
      this.camera.position.set(
        this.playerX + Math.sin(this.elapsed * 0.5) * 4.5,
        this.playerY + 4.4,
        Math.cos(this.elapsed * 0.5) * 3.5 + 6.5,
      );
      this.camera.lookAt(this.playerX, this.playerY + 1.2, 0);
    }

    this.renderer?.render(this.scene, this.camera);
    if (now - this.lastHudPush > 65) {
      this.pushHud(false);
      this.lastHudPush = now;
    }
  };

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.mode === "playing") {
      this.speed = Math.min(46, 21.5 + this.distance * 0.0115);
      const stepDist = this.speed * dt;
      this.distance += stepDist;
      this.score += stepDist * this.getMultiplier() * 1.45;
      if (this.score > this.highScore) {
        if (!this.isNewBest && this.highScore > 100) {
          this.triggerMeme("newBest", "NEW HIGH SCORE!", "#ffd60a", "RECORD");
        }
        this.highScore = Math.floor(this.score);
        this.isNewBest = true;
      }

      if (this.hoverboardTimer > 0) {
        this.hoverboardTimer = Math.max(0, this.hoverboardTimer - dt);
        this.runner.hoverboard.visible = this.hoverboardTimer > 0;
      }
      if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.sneakersTimer > 0) this.sneakersTimer = Math.max(0, this.sneakersTimer - dt);
      if (this.multiplierTimer > 0) this.multiplierTimer = Math.max(0, this.multiplierTimer - dt);
      if (this.jetpackTimer > 0) {
        this.jetpackTimer = Math.max(0, this.jetpackTimer - dt);
        if (this.jetpackTimer === 0) this.runner.jetpack.visible = false;
      }
      if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) this.toast = null;
      }
    } else {
      this.speed = 18;
      this.updateDemoAutopilot();
    }

    const moveZ = this.speed * dt;
    for (const chunk of this.chunks) {
      chunk.position.z += moveZ;
      if (chunk.position.z > 42) chunk.position.z -= NUM_CHUNKS * CHUNK_LENGTH;
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += (this.speed + obs.movingSpeed) * dt;
      obs.mesh.position.z = obs.z;
      if (obs.z - obs.length / 2 > 22) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    for (let i = this.arches.length - 1; i >= 0; i--) {
      const arch = this.arches[i];
      arch.z += moveZ;
      arch.mesh.position.z = arch.z;
      if (this.mode === "playing" && !arch.passed && arch.z >= 0) {
        arch.passed = true;
        const cp = ROAD_CHECKPOINTS.find((s) => s.id === arch.stopId);
        if (cp) {
          this.unlockedStops.add(cp.id);
          try {
            localStorage.setItem(STORAGE_KEYS.stops, JSON.stringify([...this.unlockedStops]));
          } catch {
            // ignore
          }
          memeAudio.playCheckpoint();
          memeAudio.speakMeme("newBest", cp.memeLine);
          this.score += 150 * this.getMultiplier();
          this.spawnBurst(this.playerX, this.playerY + 2.4, 0, cp.color, 20);
          this.showToast(`${cp.code}: ${cp.label}`, cp.memeLine, cp.color, "+150");
        }
      }
      if (arch.z > 24) {
        this.scene.remove(arch.mesh);
        this.arches.splice(i, 1);
      }
    }

    this.spawnedUntilZ += moveZ;
    while (this.spawnedUntilZ > -185) this.spawnNextPattern();

    this.playerX += (LANE_X[this.targetLane] - this.playerX) * Math.min(1, dt * 15);
    this.laneLean *= Math.pow(0.05, dt);
    this.groundY = this.computeGroundHeight();

    if (this.jetpackTimer > 0) {
      this.playerY += (JETPACK_HEIGHT - this.playerY) * Math.min(1, dt * 6);
      this.playerVy = 0;
      this.isGrounded = false;
      this.runner.jetpack.visible = true;
      const fl = 0.8 + Math.sin(this.elapsed * 45) * 0.25;
      this.runner.jetFlameL.scale.set(1, fl, 1);
      this.runner.jetFlameR.scale.set(1, fl, 1);
      if (Math.random() < 0.48) this.spawnBurst(this.playerX, this.playerY + 0.4, 0.5, "#ff9f1c", 1);
    } else if (this.playerY <= this.groundY + 0.05 && this.playerVy <= 0) {
      this.playerY = this.groundY;
      this.playerVy = 0;
      this.isGrounded = true;
      this.coyoteTimer = 0.09;
      if (this.jumpBufferTimer > 0) this.executeJump();
    } else {
      this.isGrounded = false;
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.playerVy -= GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY < this.groundY && this.playerVy <= 0 && this.groundY - this.playerY < 1.35) {
        this.playerY = this.groundY;
        this.playerVy = 0;
        this.isGrounded = true;
      }
    }

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += moveZ;
      if (!c.collected) {
        if (this.magnetTimer > 0 && this.mode === "playing") {
          if (Math.hypot(this.playerX - c.x, this.playerY + 1.1 - c.y, -c.z) < 13.5) c.magnetized = true;
        }
        if (c.magnetized) {
          const pull = Math.min(1, dt * 16);
          c.x += (this.playerX - c.x) * pull;
          c.y += (this.playerY + 1.1 - c.y) * pull;
          c.z += (0 - c.z) * pull;
        }
        c.mesh.position.set(c.x, c.y, c.z);
        c.mesh.rotation.y += dt * 4.2;
        if (Math.abs(c.x - this.playerX) < 1.05 && Math.abs(c.y - (this.playerY + 1.0)) < 1.35 && Math.abs(c.z) < 1.15) {
          c.collected = true;
          c.mesh.visible = false;
          if (this.mode === "playing") {
            this.coinsRun += 1;
            this.totalCoins += 1;
            this.score += 10 * this.getMultiplier();
            memeAudio.playRupee();
          }
          this.spawnBurst(c.x, c.y, 0, "#ffd60a", 5);
        }
      }
      if (c.collected || c.z > 16) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.z += moveZ;
      pu.mesh.position.set(LANE_X[pu.lane], pu.y + Math.sin(this.elapsed * 4 + i) * 0.22, pu.z);
      pu.mesh.rotation.y += dt * 2.5;
      if (!pu.collected && this.mode === "playing") {
        if (Math.abs(LANE_X[pu.lane] - this.playerX) < 1.2 && Math.abs(pu.y - (this.playerY + 1.0)) < 1.6 && Math.abs(pu.z) < 1.3) {
          pu.collected = true;
          this.collectPowerUp(pu.type);
          this.scene.remove(pu.mesh);
          this.powerUps.splice(i, 1);
          continue;
        }
      }
      if (pu.z > 16) {
        this.scene.remove(pu.mesh);
        this.powerUps.splice(i, 1);
      }
    }

    if (this.mode === "playing" && this.jetpackTimer <= 0) this.checkCollisions();

    this.animateRunner(dt);
    this.animateChaser(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
  }

  private updateDemoAutopilot(): void {
    let blocked = false;
    for (const obs of this.obstacles) {
      const front = obs.z + obs.length / 2 + (obs.hasRamp ? RAMP_LENGTH : 0);
      const back = obs.z - obs.length / 2;
      if (obs.lane === this.targetLane && front > -12 && back < 1.5) {
        if (obs.hasRamp) continue;
        if (obs.kind === "barrier_low" && this.isGrounded && front > -5.5) {
          this.playerVy = BASE_JUMP_VEL;
          this.isGrounded = false;
          return;
        }
        blocked = true;
        break;
      }
    }
    if (blocked) {
      const safe = [0, 1, 2]
        .filter((l) => l !== this.targetLane)
        .find((l) => !this.obstacles.some((o) => o.lane === l && o.z + o.length / 2 > -14 && o.z - o.length / 2 < 3.5));
      if (safe !== undefined) {
        this.laneLean = safe > this.targetLane ? 1 : -1;
        this.targetLane = safe;
      }
    }
  }

  private computeGroundHeight(): number {
    let highest = 0;
    for (const obs of this.obstacles) {
      if (!obs.surfable) continue;
      if (Math.abs(this.playerX - LANE_X[obs.lane]) > obs.width * 0.56) continue;
      const halfLen = obs.length / 2;
      if (obs.z - halfLen <= 0.3 && obs.z + halfLen >= -0.3 && this.playerY >= obs.height - 0.85) {
        highest = Math.max(highest, obs.height);
      }
      if (obs.hasRamp) {
        const rampStart = obs.z + halfLen + RAMP_LENGTH;
        const rampEnd = obs.z + halfLen;
        if (rampStart >= 0 && rampEnd <= 0) {
          const t = THREE.MathUtils.clamp(rampStart / RAMP_LENGTH, 0, 1);
          const rampY = t * obs.height;
          if (this.playerY >= rampY - 1.15) highest = Math.max(highest, rampY);
        }
      }
    }
    return highest;
  }

  private collectPowerUp(type: PowerUpType): void {
    memeAudio.playPowerUp();
    if (type === "magnet") {
      this.magnetTimer = POWERUP_DURATIONS.magnet;
      this.triggerMeme("magnet", "CHUMBAK MAGNET!", "#ff3366", "₹₹₹");
    } else if (type === "jetpack") {
      this.jetpackTimer = POWERUP_DURATIONS.jetpack;
      this.runner.jetpack.visible = true;
      for (let i = 0; i < 3; i++) this.spawnCoinLine(i, -22 - i * 18, 8, 2.2, JETPACK_HEIGHT + 0.6);
      this.triggerMeme("jetpack", "DIWALI ROCKET!", "#ff6b35", "FLY");
    } else if (type === "sneakers") {
      this.sneakersTimer = POWERUP_DURATIONS.sneakers;
      this.triggerMeme("sneakers", "SUPER BOOTS!", "#38bdf8", "JUMP");
    } else if (type === "multiplier") {
      this.multiplierTimer = POWERUP_DURATIONS.multiplier;
      this.triggerMeme("multiplier", "CUTTING CHAI 2×!", "#ffd60a", "CHAI");
    } else {
      this.hoverboards = Math.min(9, this.hoverboards + 1);
      this.triggerMeme("hoverboard", "+1 CHETAK BOARD!", "#2ec4b6", "SHIELD");
    }
    this.spawnBurst(this.playerX, this.playerY + 1.2, 0, "#ffd60a", 14);
  }

  private checkCollisions(): void {
    if (this.invulnTimer > 0) return;
    const isRolling = this.rollTimer > 0;
    const playerTop = this.playerY + (isRolling ? 0.92 : 1.72);
    const playerBottom = this.playerY;

    for (const obs of this.obstacles) {
      const dx = Math.abs(this.playerX - LANE_X[obs.lane]);
      const halfZ = obs.length / 2;
      if (obs.z + halfZ <= -0.45 || obs.z - halfZ >= 0.45) continue;

      if (obs.surfable) {
        if (playerBottom >= obs.height - 0.55) continue;
        if (obs.hasRamp && obs.z + halfZ <= 0.6) continue;
        if (dx < obs.width * 0.48) {
          if (obs.z + halfZ > 1.25 && dx > obs.width * 0.25 && !obs.stumbled) {
            obs.stumbled = true;
            this.handleStumble(LANE_X[obs.lane] > this.playerX ? -1 : 1);
            return;
          }
          this.handleImpact(obs.kind === "truck" ? "Horn OK Please Truck Hit!" : "BEST Express Bus Hit!");
          return;
        }
      } else if (obs.kind === "auto" || obs.kind === "taxi") {
        if (dx < obs.width * 0.48 && playerBottom < obs.height - 0.25) {
          this.handleImpact(obs.kind === "auto" ? "Auto-Rickshaw Cut!" : "Kaali-Peeli Taxi Jam!");
          return;
        }
      } else if (obs.kind === "barrier_low") {
        if (dx < 1.08 && playerBottom < 1.08) {
          this.handleImpact("Police Barricade!");
          return;
        }
      } else if (obs.kind === "barrier_high") {
        if (dx < 1.08 && playerTop > 1.48 && playerBottom < 2.8) {
          this.handleImpact("Overhead Road Gate!");
          return;
        }
      } else if (obs.kind === "barrier_double") {
        if (dx < 1.08 && playerBottom < 2.95) {
          this.handleImpact("Naka Bandi Barrier!");
          return;
        }
      }
    }
  }

  private handleStumble(pushDir: -1 | 1): void {
    if (this.stumbleTimer > 0 && this.invulnTimer <= 0 && this.chaserZ < 3.0) {
      this.handleImpact("Challan Kat Gaya! Caught!");
      return;
    }
    this.targetLane = THREE.MathUtils.clamp(this.targetLane + pushDir, 0, 2);
    this.stumbleTimer = 6.0;
    this.invulnTimer = 0.45;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 0.28;
    memeAudio.playStumble();
    this.triggerMeme("stumble", "OYE! SIDE DE!", "#ff6b35", "CLOSE CALL");
    this.spawnBurst(this.playerX, this.playerY + 1.0, 0, "#ffd60a", 12);
  }

  private handleImpact(reason: string): void {
    if (this.hoverboardTimer > 0) {
      this.hoverboardTimer = 0;
      this.runner.hoverboard.visible = false;
      this.invulnTimer = 1.65;
      this.shakeTimer = 0.4;
      this.shakeIntensity = 0.55;
      this.hitStopTimer = 0.06;
      memeAudio.playShieldBreak();
      this.triggerMeme("save", "BACH GAYA GURU!", "#2ec4b6", "SAVED!");
      this.spawnBurst(this.playerX, this.playerY + 1.0, -0.5, "#00f5ff", 28);
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        if (this.obstacles[i].z > -28 && this.obstacles[i].z < 6) {
          this.scene.remove(this.obstacles[i].mesh);
          this.obstacles.splice(i, 1);
        }
      }
      this.pushHud(true);
      return;
    }

    this.mode = "gameover";
    this.deathReason = reason;
    memeAudio.stopGroove();
    memeAudio.playMemeCrash();
    this.memeQuote = memeAudio.speakMeme("gameover");
    this.shakeTimer = 0.5;
    this.shakeIntensity = 0.65;
    this.spawnBurst(this.playerX, this.playerY + 1.0, 0, "#e63946", 26);
    try {
      localStorage.setItem(STORAGE_KEYS.highScore, String(Math.floor(this.highScore)));
      localStorage.setItem(STORAGE_KEYS.totalCoins, String(Math.floor(this.totalCoins)));
    } catch {
      // ignore
    }
    this.pushHud(true);
  }

  private animateRunner(dt: number): void {
    this.runner.root.position.set(this.playerX, this.playerY, 0);
    this.runner.shadow.position.y = Math.max(0, this.groundY - this.playerY) + 0.04;
    const sc = Math.max(0.35, 1 - (this.playerY - this.groundY) * 0.12);
    this.runner.shadow.scale.set(sc, sc, sc);

    this.runner.magnetAura.visible = this.magnetTimer > 0;
    if (this.magnetTimer > 0) {
      const s = 1 + Math.sin(this.elapsed * 10) * 0.14;
      this.runner.magnetAura.scale.set(s, s, s);
    }

    const r = this.runner;
    const body = r.bodyGroup;
    const speedFactor = this.speed / 22;

    if (this.rollTimer > 0) {
      const p = 1 - this.rollTimer / ROLL_DURATION;
      body.position.set(0, 0.56 - Math.sin(p * Math.PI) * 0.08, 0);
      body.rotation.set(-p * Math.PI * 2, 0, -this.laneLean * 0.18);
      r.hips.position.y = 0;
      r.hips.rotation.set(0, 0, 0);
      r.torso.rotation.set(-0.55, 0, 0);
      r.head.rotation.set(-0.35, 0, 0);
      r.leftLeg.rotation.set(1.25, 0, 0.1);
      r.leftKnee.rotation.set(-1.55, 0, 0);
      r.rightLeg.rotation.set(1.25, 0, -0.1);
      r.rightKnee.rotation.set(-1.55, 0, 0);
      r.leftArm.rotation.set(0.95, 0, -0.2);
      r.leftElbow.rotation.set(1.35, 0, 0);
      r.rightArm.rotation.set(0.95, 0, 0.2);
      r.rightElbow.rotation.set(1.35, 0, 0);
      body.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 18) % 2 === 0;
      return;
    }

    body.position.set(0, 0, 0);

    if (this.hoverboardTimer > 0) {
      const carve = Math.sin(this.elapsed * 6.5) * 0.05;
      r.hoverboard.rotation.set(0.03 * Math.sin(this.elapsed * 5), 0, -this.laneLean * 0.34 + carve);
      r.hoverboard.position.set(0, 0.24 + Math.sin(this.elapsed * 8) * 0.05, 0.04);
      body.rotation.set(0, -1.08, -this.laneLean * 0.24);
      r.hips.position.y = 0.94 + Math.sin(this.elapsed * 8) * 0.05;
      r.hips.rotation.set(0, 0, carve * 0.5);
      r.torso.rotation.set(-0.1, 0.65, 0.06);
      r.head.rotation.set(0.08, 0.44, 0);
      r.leftLeg.rotation.set(0.32, 0.2, 0.28);
      r.leftKnee.rotation.set(-0.56, 0, 0);
      r.rightLeg.rotation.set(-0.22, -0.2, -0.26);
      r.rightKnee.rotation.set(-0.42, 0, 0);
      r.leftArm.rotation.set(0.25, 0, -1.05);
      r.leftElbow.rotation.set(0.45, 0, 0);
      r.rightArm.rotation.set(-0.25, 0, 1.05);
      r.rightElbow.rotation.set(0.55, 0, 0);
    } else if (this.jetpackTimer > 0) {
      body.rotation.set(-0.62, 0, -this.laneLean * 0.38);
      r.hips.position.y = 0.9 + Math.sin(this.elapsed * 10) * 0.06;
      r.hips.rotation.set(0, 0, 0);
      r.torso.rotation.set(-0.12, 0, 0);
      r.head.rotation.set(0.48, 0, 0);
      r.leftLeg.rotation.set(-0.18 + Math.sin(this.elapsed * 14) * 0.06, 0, 0.08);
      r.leftKnee.rotation.set(-0.32, 0, 0);
      r.rightLeg.rotation.set(-0.24 - Math.sin(this.elapsed * 14) * 0.06, 0, -0.08);
      r.rightKnee.rotation.set(-0.38, 0, 0);
      r.leftArm.rotation.set(0.55, 0, -0.35);
      r.leftElbow.rotation.set(0.35, 0, 0);
      r.rightArm.rotation.set(0.45, 0, 0.35);
      r.rightElbow.rotation.set(0.45, 0, 0);
    } else if (!this.isGrounded) {
      body.rotation.set(-0.14, 0, -this.laneLean * 0.28);
      r.hips.position.y = 0.92;
      r.hips.rotation.set(0, 0.14, 0);
      r.torso.rotation.set(-0.18, -0.14, 0);
      r.head.rotation.set(0.22, 0, 0);
      r.leftLeg.rotation.set(0.95, 0, 0.08);
      r.leftKnee.rotation.set(-1.12, 0, 0);
      r.rightLeg.rotation.set(-0.48, 0, -0.08);
      r.rightKnee.rotation.set(-0.68, 0, 0);
      r.leftArm.rotation.set(-0.55, 0, -0.25);
      r.leftElbow.rotation.set(0.9, 0, 0);
      r.rightArm.rotation.set(0.95, 0, 0.22);
      r.rightElbow.rotation.set(1.05, 0, 0);
    } else {
      this.runCycle += dt * 13.5 * speedFactor;
      const p = this.runCycle;
      const swing = Math.sin(p);
      body.rotation.set(0, 0, -this.laneLean * 0.3);
      r.hips.position.y = 0.87 + Math.abs(Math.cos(p)) * 0.14;
      r.hips.rotation.set(0, swing * 0.18, -swing * 0.055);
      r.torso.rotation.set(-0.24, -swing * 0.26, swing * 0.04);
      r.head.rotation.set(0.2, swing * 0.09, 0);
      const lHip = swing * 0.96;
      r.leftLeg.rotation.set(lHip, 0, 0.04);
      r.leftKnee.rotation.set(lHip > 0 ? -(0.28 + swing * 0.42) : -(0.28 + Math.abs(swing) * 1.15), 0, 0);
      const rHip = -swing * 0.96;
      r.rightLeg.rotation.set(rHip, 0, -0.04);
      r.rightKnee.rotation.set(rHip > 0 ? -(0.28 - swing * 0.42) : -(0.28 + Math.abs(swing) * 1.15), 0, 0);
      r.leftArm.rotation.set(-swing * 0.95, 0, -0.18);
      r.leftElbow.rotation.set(0.95 + Math.max(0, -swing) * 0.55, 0, 0);
      r.rightArm.rotation.set(swing * 0.95, 0, 0.18);
      r.rightElbow.rotation.set(0.95 + Math.max(0, swing) * 0.55, 0, 0);
    }
    body.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 18) % 2 === 0;
  }

  private animateChaser(dt: number): void {
    const visible = this.mode === "playing" && (this.stumbleTimer > 0 || this.distance < 32);
    const targetZ = visible ? (this.stumbleTimer > 0 ? 3.6 : 5.2) : 12.5;
    this.chaserZ += (targetZ - this.chaserZ) * Math.min(1, dt * 4.5);
    this.chaserX += (this.playerX - this.chaserX) * Math.min(1, dt * 7);
    this.chaser.root.position.set(this.chaserX, 0, this.chaserZ);
    const swing = Math.sin(this.runCycle * 1.05);
    this.chaser.guardBody.position.y = Math.abs(Math.cos(this.runCycle)) * 0.12;
    this.chaser.guardBody.rotation.x = -0.16;
    this.chaser.guardLegL.rotation.x = swing * 0.72;
    this.chaser.guardLegR.rotation.x = -swing * 0.72;
    this.chaser.guardArmL.rotation.x = -swing * 0.65;
    this.chaser.guardArmR.rotation.x = swing * 0.65 + 0.35;
    this.chaser.dog.position.y = Math.abs(Math.sin(this.runCycle * 1.3)) * 0.18;
    this.chaser.dogLegs.forEach((leg, i) => {
      leg.rotation.x = (i % 2 === 0 ? 1 : -1) * swing * 0.72;
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += (p.vz + this.speed * 0.12) * dt;
      const s = p.scale0 * (p.life / p.maxLife);
      p.mesh.scale.set(s, s, s);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
    }
  }

  private updateCamera(dt: number): void {
    let tx = this.playerX * 0.7;
    let ty = this.playerY + 5.25 + (this.jetpackTimer > 0 ? 1.4 : 0);
    let tz = this.jetpackTimer > 0 ? 10.6 : 8.95;
    let ly = this.playerY + 1.9;
    let fov = 58 + (this.speed - 21) * 0.42 + (this.jetpackTimer > 0 ? 8 : 0);
    if (this.mode === "home") {
      tx = Math.sin(this.elapsed * 0.42) * 3.1 + this.playerX * 0.45;
      ty = 4.5 + Math.sin(this.elapsed * 0.65) * 0.5;
      tz = 8.4;
      ly = 2.3;
      fov = 60;
    }
    this.camX += (tx - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (ty - this.camY) * Math.min(1, dt * 5.2);
    this.camZ += (tz - this.camZ) * Math.min(1, dt * 5.0);
    this.camLookY += (ly - this.camLookY) * Math.min(1, dt * 6.5);
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
    }
    this.camera.position.set(this.camX + sx, this.camY + sy, this.camZ);
    this.camera.lookAt(this.playerX * 0.45, this.camLookY, -16);
    if (Math.abs(this.camera.fov - fov) > 0.1) {
      this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
    }
  }

  private getMultiplier(): number {
    return (1 + Math.floor(this.distance / 260)) * (this.multiplierTimer > 0 ? 2 : 1);
  }

  private pushHud(force: boolean): void {
    if (!force && this.disposed) return;
    const activePowerUps: ActivePowerUp[] = [];
    if (this.magnetTimer > 0) activePowerUps.push({ type: "magnet", remaining: this.magnetTimer, duration: POWERUP_DURATIONS.magnet });
    if (this.jetpackTimer > 0) activePowerUps.push({ type: "jetpack", remaining: this.jetpackTimer, duration: POWERUP_DURATIONS.jetpack });
    if (this.sneakersTimer > 0) activePowerUps.push({ type: "sneakers", remaining: this.sneakersTimer, duration: POWERUP_DURATIONS.sneakers });
    if (this.multiplierTimer > 0) activePowerUps.push({ type: "multiplier", remaining: this.multiplierTimer, duration: POWERUP_DURATIONS.multiplier });

    this.onHudUpdate({
      mode: this.mode,
      score: Math.floor(this.score),
      highScore: Math.floor(this.highScore),
      isNewBest: this.isNewBest,
      coins: this.coinsRun,
      totalCoins: this.totalCoins,
      distance: Math.floor(this.distance),
      speed: Math.round(this.speed * 3.2),
      multiplier: this.getMultiplier(),
      hoverboards: this.hoverboards,
      hoverboardActive: this.hoverboardTimer > 0,
      hoverboardRemaining: this.hoverboardTimer,
      hoverboardDuration: HOVERBOARD_DURATION,
      activePowerUps,
      unlockedStops: [...this.unlockedStops],
      chaserDanger: this.mode === "playing" && this.stumbleTimer > 0,
      toast: this.toast,
      deathReason: this.deathReason,
      memeQuote: this.memeQuote,
      muted: memeAudio.isMuted(),
      voiceEnabled: memeAudio.isVoiceEnabled(),
      nightMode: this.nightMode,
      webglReady: this.webglReady,
    });
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer?.setSize(w, h, false);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (this.mode === "playing") {
        e.preventDefault();
        this.pause();
      } else if (this.mode === "paused") {
        e.preventDefault();
        this.resume();
      }
      return;
    }
    if (e.key === "f" || e.key === "F") {
      this.honkHorn();
      return;
    }
    if (this.mode !== "playing") return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      e.preventDefault();
      this.triggerLeft();
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      this.triggerRight();
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      e.preventDefault();
      this.triggerJump();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      e.preventDefault();
      this.triggerRoll();
    } else if (e.key === " ") {
      e.preventDefault();
      const now = performance.now();
      if (now - this.lastSpaceTime < 300) {
        this.activateHoverboard();
        this.lastSpaceTime = 0;
      } else {
        this.lastSpaceTime = now;
        this.triggerJump();
      }
    } else if (e.key === "b" || e.key === "B" || e.key === "h" || e.key === "H") {
      e.preventDefault();
      this.activateHoverboard();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== "playing") return;
    this.touchActive = true;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    const now = performance.now();
    if (now - this.lastTapTime < 280) {
      this.activateHoverboard();
      this.lastTapTime = 0;
    } else {
      this.lastTapTime = now;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.touchActive || this.mode !== "playing") return;
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    if (Math.hypot(dx, dy) < 28) return;
    this.touchActive = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) this.triggerRight();
      else this.triggerLeft();
    } else {
      if (dy < 0) this.triggerJump();
      else this.triggerRoll();
    }
  };

  private handlePointerUp = (): void => {
    this.touchActive = false;
  };

  private bindEvents(): void {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("resize", this.handleResize);
    if (this.renderer) {
      this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
    }
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("resize", this.handleResize);
    if (this.renderer) {
      this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
      window.removeEventListener("pointermove", this.handlePointerMove);
      window.removeEventListener("pointerup", this.handlePointerUp);
    }
  }
}
