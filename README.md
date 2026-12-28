# Gully Runner 3D 🇮🇳

An endless 3D runner set on chaotic, sunlit **Indian roads** — dodge **Auto-Rickshaws**, **Kolkata Yellow Taxis**, **BEST Express Buses**, **"HORN OK PLEASE" Highway Trucks**, and **Police Barricades** while escaping **Traffic Police (Mama) & Sheru** with procedural **Indian meme sounds**!

## Features
- **3D Indian Roads & Bazaar World**: Asphalt highway with black-and-yellow curbs, `CHAI TAPRI`, `SHARMA DHABA`, `BENGAL SWEETS`, and `RAJU PUNCTURE` storefronts, hanging festival buntings/torans, Gulmohar trees, and funny roadside billboards (`HORN OK PLEASE`, `SILK BOARD`, `CHAI ₹10`, `SHARMA JI`).
- **Iconic Indian Vehicles**:
  - Decorated **"HORN OK PLEASE"** Highway Trucks (climbable ramp to surf on the roof!)
  - Red **BEST Express Buses** (stationary & oncoming with headlights, climbable ramp!)
  - Green & Yellow **Auto-Rickshaws (Tuk-Tuks)**
  - Classic **Yellow Ambassador / Kaali-Peeli Taxis**
- **Desi Power-Ups**:
  - **Cutting Chai** (`2×` Score Multiplier)
  - **Diwali Rocket** (Jetpack sky coin bonanza)
  - **Chumbak Magnet** (pulls all `₹` coins)
  - **Super Boots** (high jumps onto buses & trucks)
  - **Chetak Hover-Board** (crash shield with shockwave save!)
- **Original Indian Meme Audio Pack** (`public/sounds/*.mp3`, preloaded single-channel playback + separate voice toggle):
  - **Horn (`F` / HORN button):** Real Indian Bus/Truck horn (`horn.mp3`) & *"Jaldi waha se hato!"* (`jaldi_hato.mp3`)
  - **Run Start:** *"Chalo!"* (`chalo.mp3`)
  - **Stumble / Close Call:** *"Abe saale!"*, *"Aayein?!"*, *"Jaldi waha se hato!"*, *"Ruko jara sabar karo!"*
  - **Chetak Board / Save:** *"Abhi maza ayega na bhidu!"*, *"Kya baat hai sir!"*, *"Waah kya scene hai!"*
  - **Chumbak Magnet:** *"Paisa hi paisa hoga!"* (`paisa.mp3`)
  - **Diwali Rocket Jetpack:** *"Systumm faad denge!"* (`system.mp3`)
  - **Game Over / Crash:** *"Khatam! Tata! Bye-bye!"*, *"Moye moye!"*, *"Dhoom tana na!"*
  - **Micro-SFX & Groove:** Zero-latency Web Audio `₹` coin bell, rickshaw *tring-tring* lane switch, jump/roll, and gentle Dhol Keherwa groove
- **Day & Diwali Night Bazaar Mode**: Toggle anytime from the top bar.

## Controls
- **Move Lanes:** `←` / `→` or `A` / `D` (or swipe left/right)
- **Jump:** `↑` / `W` / `Space` (or swipe up)
- **Roll / Fast Drop:** `↓` / `S` (or swipe down)
- **Chetak Hover-Board:** Double-tap `Space` or press `B`
- **Horn OK Please:** `F`
- **Pause:** `P` / `Esc`

## Local Development
```bash
npm install
npm run dev
npm run build
```

Built with **React**, **TypeScript**, **Three.js**, and **Vite**. Automated GitHub Pages deployment is configured via `.github/workflows/deploy.yml`.
