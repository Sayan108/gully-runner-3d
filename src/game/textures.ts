import * as THREE from "three";

export interface BillboardSpec {
  top: string;
  main: string;
  sub: string;
  bg: string;
  accent: string;
}

export const ROAD_BILLBOARDS: BillboardSpec[] = [
  {
    top: "NH-44 · DESI HIGHWAY",
    main: "HORN OK",
    sub: "PLEASE · USE DIPPER AT NIGHT",
    bg: "#ff9f1c",
    accent: "#141c2c",
  },
  {
    top: "GARAM GARAM",
    main: "CHAI ₹10",
    sub: "ADRAK · ELAICHI · CUTTING",
    bg: "#e63946",
    accent: "#ffd60a",
  },
  {
    top: "ALERT · 2 KM AHEAD",
    main: "SILK BOARD",
    sub: "MAY GOD HELP YOU",
    bg: "#0077b6",
    accent: "#ffd60a",
  },
  {
    top: "SHARMA JI SAYS",
    main: "BHAAG BETA",
    sub: "MERE BETE NE 10K KIYA!",
    bg: "#2a9d8f",
    accent: "#ffffff",
  },
  {
    top: "CHALLAN WARNING",
    main: "STOP POLICE",
    sub: "HELMET & PAPERS NIKALO",
    bg: "#ffd60a",
    accent: "#141c2c",
  },
];

export const SHOP_SIGNS = [
  { name: "CHAI TAPRI", sub: "₹10 CUTTING", bg: "#ff6b35", awning: "#ffd60a" },
  { name: "BENGAL SWEETS", sub: "RASGULLA FRESH", bg: "#e6396b", awning: "#ffffff" },
  { name: "SHARMA DHABA", sub: "DAL TADKA 24×7", bg: "#0077b6", awning: "#ffd60a" },
  { name: "RAJU PUNCTURE", sub: "AIR & TYRE", bg: "#16a34a", awning: "#e2e8f0" },
];

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")!];
}

function finalizeTexture(canvas: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = rx > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = ry > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class IndianRoadTextures {
  public asphalt: THREE.CanvasTexture;
  public curb: THREE.CanvasTexture;
  public policeBarrier: THREE.CanvasTexture;
  public rampStripe: THREE.CanvasTexture;
  public truckRear: THREE.CanvasTexture;
  public truckSide: THREE.CanvasTexture;
  public busSide: THREE.CanvasTexture;
  public busFront: THREE.CanvasTexture;
  public billboards: THREE.CanvasTexture[];
  public shopFronts: THREE.CanvasTexture[];
  public buildingDayA: THREE.CanvasTexture;
  public buildingDayB: THREE.CanvasTexture;
  public buildingNight: THREE.CanvasTexture;
  public skyDay: THREE.CanvasTexture;
  public skyNight: THREE.CanvasTexture;
  private all: THREE.Texture[] = [];

  constructor() {
    this.asphalt = this.createAsphaltTexture();
    this.curb = this.createCurbTexture();
    this.policeBarrier = this.createPoliceBarrierTexture();
    this.rampStripe = this.createRampTexture();
    this.truckRear = this.createTruckRearTexture();
    this.truckSide = this.createTruckSideTexture();
    this.busSide = this.createBusSideTexture();
    this.busFront = this.createBusFrontTexture();
    this.billboards = ROAD_BILLBOARDS.map((b) => this.createBillboard(b));
    this.shopFronts = SHOP_SIGNS.map((s) => this.createShopFront(s));
    this.buildingDayA = this.createBuilding("#f4d3b0", "#c97a4a", "#fff3b0", false);
    this.buildingDayB = this.createBuilding("#b8e0d2", "#4f7d73", "#ffffff", false);
    this.buildingNight = this.createBuilding("#1d2842", "#0f172a", "#ffd60a", true);
    this.skyDay = this.createSky(false);
    this.skyNight = this.createSky(true);

    this.all = [
      this.asphalt,
      this.curb,
      this.policeBarrier,
      this.rampStripe,
      this.truckRear,
      this.truckSide,
      this.busSide,
      this.busFront,
      ...this.billboards,
      ...this.shopFronts,
      this.buildingDayA,
      this.buildingDayB,
      this.buildingNight,
      this.skyDay,
      this.skyNight,
    ];
  }

  public dispose(): void {
    this.all.forEach((t) => t.dispose());
  }

  private createAsphaltTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 512);
    // Warm sun-baked Indian highway tarmac
    ctx.fillStyle = "#3f434a";
    ctx.fillRect(0, 0, 512, 512);

    // Asphalt grain & dust near edges
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const s = 1 + Math.random() * 2.2;
      ctx.fillStyle =
        Math.random() > 0.65
          ? "rgba(255,244,225,0.08)"
          : Math.random() > 0.3
            ? "rgba(0,0,0,0.16)"
            : "rgba(180,140,100,0.08)";
      ctx.fillRect(x, y, s, s);
    }

    // Dusty ochre road shoulders
    const leftDust = ctx.createLinearGradient(0, 0, 62, 0);
    leftDust.addColorStop(0, "rgba(194, 150, 98, 0.55)");
    leftDust.addColorStop(1, "rgba(194, 150, 98, 0)");
    ctx.fillStyle = leftDust;
    ctx.fillRect(0, 0, 62, 512);

    const rightDust = ctx.createLinearGradient(450, 0, 512, 0);
    rightDust.addColorStop(0, "rgba(194, 150, 98, 0)");
    rightDust.addColorStop(1, "rgba(194, 150, 98, 0.55)");
    ctx.fillStyle = rightDust;
    ctx.fillRect(450, 0, 62, 512);

    // Crisp yellow outer lane lines
    ctx.fillStyle = "#f5b700";
    ctx.fillRect(26, 0, 10, 512);
    ctx.fillRect(476, 0, 10, 512);

    // Dashed white dividers between 3 Indian road lanes (at 1/3 and 2/3)
    ctx.fillStyle = "#f1f5f9";
    for (let y = 20; y < 512; y += 128) {
      ctx.fillRect(169, y, 10, 68);
      ctx.fillRect(333, y, 10, 68);
    }

    // Subtle classic Indian road zebra/patch character
    ctx.fillStyle = "rgba(30, 32, 36, 0.35)";
    ctx.beginPath();
    ctx.ellipse(256, 340, 22, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();

    return finalizeTexture(canvas, 1, 2);
  }

  private createCurbTexture(): THREE.CanvasTexture {
    // Classic Indian black-and-yellow painted concrete footpath kerb!
    const [canvas, ctx] = makeCanvas(256, 256);
    for (let y = 0; y < 256; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? "#ffd60a" : "#1a1f29";
      ctx.fillRect(0, y, 256, 64);
    }
    return finalizeTexture(canvas, 1, 3);
  }

  private createPoliceBarrierTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(0, 0, 256, 128);

    // Diagonal navy stripes on edges
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 112, 256, 16);

    ctx.fillStyle = "#e63946";
    ctx.fillRect(16, 28, 224, 72);

    ctx.font = "900 38px 'Fredoka', Impact, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STOP · POLICE", 128, 64);
    return finalizeTexture(canvas, 1, 1);
  }

  private createRampTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = "#374151";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 20; y < 256; y += 64) {
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(42, y + 36);
      ctx.lineTo(128, y);
      ctx.lineTo(214, y + 36);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(0, 0, 18, 256);
    ctx.fillRect(238, 0, 18, 256);
    return finalizeTexture(canvas, 1, 1);
  }

  private createTruckRearTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(256, 256);
    // Iconic vibrant Indian Highway Truck Art!
    ctx.fillStyle = "#d62828";
    ctx.fillRect(0, 0, 256, 256);

    // Painted border frame
    ctx.strokeStyle = "#ffd60a";
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 236, 236);

    // Top garland arch
    ctx.fillStyle = "#2ec4b6";
    ctx.fillRect(22, 22, 212, 48);
    ctx.font = "900 32px 'Fredoka', Impact, sans-serif";
    ctx.fillStyle = "#ffd60a";
    ctx.textAlign = "center";
    ctx.fillText("HORN OK", 128, 57);

    // Center "OK" glowing lotus circle
    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    ctx.arc(128, 128, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#111827";
    ctx.stroke();

    ctx.font = "900 42px 'Fredoka', Impact, sans-serif";
    ctx.fillStyle = "#111827";
    ctx.fillText("OK", 128, 142);

    // Bottom bumper tagline
    ctx.fillStyle = "#141c2c";
    ctx.fillRect(16, 186, 224, 52);
    ctx.font = "900 26px 'Fredoka', sans-serif";
    ctx.fillStyle = "#ffd60a";
    ctx.fillText("PLEASE · WAIT", 128, 221);

    return finalizeTexture(canvas, 1, 1);
  }

  private createTruckSideTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = "#f77f00";
    ctx.fillRect(0, 0, 512, 256);

    // Festive truck-art bands
    ctx.fillStyle = "#d62828";
    ctx.fillRect(0, 0, 512, 40);
    ctx.fillStyle = "#2a9d8f";
    ctx.fillRect(0, 178, 512, 78);
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(0, 162, 512, 16);

    // Decorative diamond panels
    for (let x = 32; x < 480; x += 96) {
      ctx.fillStyle = "#ffd60a";
      ctx.beginPath();
      ctx.moveTo(x + 36, 58);
      ctx.lineTo(x + 72, 102);
      ctx.lineTo(x + 36, 146);
      ctx.lineTo(x, 102);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#141c2c";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(x + 36, 102, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = "900 32px 'Fredoka', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText("ALL INDIA PERMIT · NH-44", 256, 226);

    return finalizeTexture(canvas, 1, 1);
  }

  private createBusSideTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 256);
    // Iconic Indian Red & Cream State/BEST Bus ("Lal Pari")
    ctx.fillStyle = "#c81d25";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(0, 58, 512, 86);
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(0, 144, 512, 14);

    // Passenger windows
    for (let x = 22; x < 470; x += 78) {
      ctx.fillStyle = "#1c2836";
      ctx.beginPath();
      ctx.roundRect(x, 68, 62, 66, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(180,225,255,0.28)";
      ctx.fillRect(x + 6, 74, 16, 52);
    }

    ctx.font = "900 28px 'Fredoka', sans-serif";
    ctx.fillStyle = "#ffd60a";
    ctx.textAlign = "center";
    ctx.fillText("BEST EXPRESS · SILK BOARD", 256, 206);
    return finalizeTexture(canvas, 1, 1);
  }

  private createBusFrontTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = "#c81d25";
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.roundRect(18, 26, 220, 166, 16);
    ctx.fill();

    // Destination LED sign
    ctx.fillStyle = "#111827";
    ctx.fillRect(42, 34, 172, 30);
    ctx.font = "bold 18px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#ffd60a";
    ctx.textAlign = "center";
    ctx.fillText("HOWRAH · 404", 128, 55);

    // Windshield
    ctx.fillStyle = "#1b263b";
    ctx.beginPath();
    ctx.roundRect(30, 74, 196, 82, 10);
    ctx.fill();

    // Headlights
    ctx.fillStyle = "#fff9c4";
    ctx.beginPath();
    ctx.arc(54, 198, 16, 0, Math.PI * 2);
    ctx.arc(202, 198, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#141c2c";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(92, 188, 72, 22);
    ctx.font = "bold 13px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#141c2c";
    ctx.fillText("DL 1P 420", 128, 204);

    return finalizeTexture(canvas, 1, 1);
  }

  private createBillboard(spec: BillboardSpec): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#141c2c";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);

    ctx.font = "800 26px 'IBM Plex Mono', monospace";
    ctx.fillStyle = spec.accent;
    ctx.textAlign = "center";
    ctx.fillText(spec.top, 256, 62);

    ctx.font = "900 72px 'Fredoka', Impact, sans-serif";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#141c2c";
    ctx.strokeText(spec.main, 256, 142);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(spec.main, 256, 142);

    ctx.fillStyle = "#141c2c";
    ctx.fillRect(46, 182, 420, 42);
    ctx.font = "700 22px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#ffd60a";
    ctx.fillText(spec.sub, 256, 210);
    return finalizeTexture(canvas, 1, 1);
  }

  private createShopFront(spec: (typeof SHOP_SIGNS)[number]): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = "#f4e1c1";
    ctx.fillRect(0, 0, 512, 256);

    // Colorful signboard header
    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, 512, 86);
    ctx.strokeStyle = "#141c2c";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 78);

    ctx.font = "900 44px 'Fredoka', Impact, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(spec.name, 256, 52);

    ctx.font = "800 18px 'IBM Plex Mono', monospace";
    ctx.fillStyle = "#ffd60a";
    ctx.fillText(spec.sub, 256, 75);

    // Striped awning
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? spec.awning : spec.bg;
      ctx.fillRect(x, 86, 64, 34);
    }

    // Shop shutters / counter
    ctx.fillStyle = "#334155";
    ctx.fillRect(36, 134, 440, 122);
    for (let y = 148; y < 250; y += 16) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(36, y, 440, 6);
    }
    return finalizeTexture(canvas, 1, 1);
  }

  private createBuilding(wall: string, frame: string, lit: string, night: boolean): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 26; y < 490; y += 56) {
      for (let x = 22; x < 236; x += 50) {
        const isLit = Math.random() > (night ? 0.52 : 0.72);
        ctx.fillStyle = frame;
        ctx.fillRect(x - 3, y - 3, 34, 40);
        ctx.fillStyle = isLit ? lit : night ? "#1b2d48" : "#5e748a";
        ctx.fillRect(x, y, 28, 34);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  }

  private createSky(night: boolean): THREE.CanvasTexture {
    const [canvas, ctx] = makeCanvas(512, 512);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (night) {
      // Festive Indian Night Bazaar / Diwali glow horizon
      grad.addColorStop(0, "#0b132b");
      grad.addColorStop(0.5, "#1c2541");
      grad.addColorStop(0.8, "#452d4e");
      grad.addColorStop(1, "#ff9f1c");
    } else {
      // Warm Golden-Hour Indian Afternoon Sky!
      grad.addColorStop(0, "#1c92d2");
      grad.addColorStop(0.45, "#67c7f5");
      grad.addColorStop(0.75, "#ffe8b6");
      grad.addColorStop(1, "#ffbd69");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    if (night) {
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgba(255,244,180,${0.3 + Math.random() * 0.7})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 240, 2, 2);
      }
    } else {
      ctx.fillStyle = "rgba(255,250,235,0.65)";
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.ellipse((i * 68 + 20) % 512, 165 + (i % 3) * 30, 42, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return finalizeTexture(canvas, 1, 1);
  }
}

export function createRoadArchTexture(
  code: string,
  label: string,
  sublabel: string,
  color: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = "#141c2c";
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = color;
  ctx.fillRect(10, 10, 492, 140);
  ctx.fillStyle = "#141c2c";
  ctx.fillRect(22, 22, 468, 116);

  ctx.fillStyle = color;
  ctx.fillRect(36, 36, 128, 34);
  ctx.font = "800 20px 'IBM Plex Mono', monospace";
  ctx.fillStyle = "#141c2c";
  ctx.textAlign = "center";
  ctx.fillText(code, 100, 60);

  ctx.font = "900 46px 'Fredoka', Impact, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText(label, 180, 76);

  ctx.font = "700 21px 'IBM Plex Mono', monospace";
  ctx.fillStyle = color;
  ctx.fillText(sublabel.toUpperCase(), 38, 116);
  return finalizeTexture(canvas, 1, 1);
}
