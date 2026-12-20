// ============================================================================
// game.js — Dapur Duo v3 (10 Level, Floating Joystick, PWA, 4-Arah Sprite)
// ============================================================================
import { FirebaseCoopClient, isFirebaseConfigured } from "./firebase.js";

const TILE = 64;
const COLS = 10;
const ROWS = 6;
const KITCHEN_W = COLS * TILE; // 640
const CUSTOMER_LANE_W = 360;   // area rumput luas di kanan agar pelanggan berjalan jauh dari luar layar
const CANVAS_W = KITCHEN_W + CUSTOMER_LANE_W; // 1000
const CANVAS_H = ROWS * TILE;  // 384

const CUSTOMER_SLOTS = [
  { x: 674, y: 96,  conveyorRow: 1 }, // depan conveyor baris 1
  { x: 674, y: 160, conveyorRow: 2 }, // depan conveyor baris 2
  { x: 674, y: 224, conveyorRow: 3 }, // depan conveyor baris 3
  { x: 674, y: 288, conveyorRow: 4 }, // depan conveyor baris 4
  { x: 810, y: 160, conveyorRow: null }, // antre di belakang
  { x: 810, y: 224, conveyorRow: null }  // antre di belakang
];

// ===== RESEP MENU =====
const RECIPES = {
  burger_plain: {
    id: "burger_plain",
    name: "Burger Polos",
    ingredients: ["bun", "patty_cooked"],
    points: 40,
    duration: 50
  },
  burger_lettuce: {
    id: "burger_lettuce",
    name: "Burger Selada",
    ingredients: ["bun", "patty_cooked", "lettuce_sliced"],
    points: 60,
    duration: 56
  },
  burger_tomato: {
    id: "burger_tomato",
    name: "Burger Tomat",
    ingredients: ["bun", "patty_cooked", "tomato_sliced"],
    points: 60,
    duration: 56
  },
  burger_veggie: {
    id: "burger_veggie",
    name: "Burger Sayur",
    ingredients: ["bun", "lettuce_sliced", "tomato_sliced"],
    points: 55,
    duration: 52
  },
  burger_deluxe: {
    id: "burger_deluxe",
    name: "Burger Komplit",
    ingredients: ["bun", "patty_cooked", "lettuce_sliced", "tomato_sliced"],
    points: 90,
    duration: 64
  }
};

// ===== 10 LEVEL PROGRESIF (Solo tetap bisa tamat, 2P makin lega!) =====
const LEVELS = {
  1: {
    title: "Pemanasan Dapur",
    desc: "Burger Polos & Selada • Ritme santai",
    duration: 120,
    orderInterval: 13.0,
    maxOrders: 3,
    cookTime: 6.5,
    burnTime: 9.0,
    orderTimeMult: 1.15,
    recipePool: ["burger_plain", "burger_plain", "burger_lettuce"],
    stars: [80, 140, 200]
  },
  2: {
    title: "Buka Pagi",
    desc: "Tambah Burger Tomat • Masih santai",
    duration: 130,
    orderInterval: 11.8,
    maxOrders: 4,
    cookTime: 6.3,
    burnTime: 8.6,
    orderTimeMult: 1.1,
    recipePool: ["burger_plain", "burger_lettuce", "burger_tomato"],
    stars: [100, 180, 250]
  },
  3: {
    title: "Menu Sehat",
    desc: "Masuk Burger Sayur • Potong lebih sering",
    duration: 140,
    orderInterval: 10.8,
    maxOrders: 4,
    cookTime: 6.1,
    burnTime: 8.2,
    orderTimeMult: 1.05,
    recipePool: ["burger_plain", "burger_lettuce", "burger_tomato", "burger_veggie"],
    stars: [120, 210, 300]
  },
  4: {
    title: "Burger Komplit!",
    desc: "Resep 4 bahan mulai masuk antrean",
    duration: 150,
    orderInterval: 10.0,
    maxOrders: 4,
    cookTime: 5.9,
    burnTime: 7.8,
    orderTimeMult: 1.0,
    recipePool: ["burger_plain", "burger_lettuce", "burger_tomato", "burger_deluxe"],
    stars: [140, 240, 340]
  },
  5: {
    title: "Jam Makan Siang",
    desc: "Semua menu aktif • Antrean lebih ramai",
    duration: 150,
    orderInterval: 9.2,
    maxOrders: 5,
    cookTime: 5.7,
    burnTime: 7.4,
    orderTimeMult: 0.95,
    recipePool: ["burger_plain", "burger_lettuce", "burger_tomato", "burger_veggie", "burger_deluxe"],
    stars: [160, 270, 380]
  },
  6: {
    title: "Kompor Panas",
    desc: "Daging lebih cepat matang & cepat gosong",
    duration: 160,
    orderInterval: 8.6,
    maxOrders: 5,
    cookTime: 5.5,
    burnTime: 7.0,
    orderTimeMult: 0.92,
    recipePool: ["burger_lettuce", "burger_tomato", "burger_veggie", "burger_deluxe"],
    stars: [180, 300, 420]
  },
  7: {
    title: "Serbuan Pelanggan",
    desc: "Pesanan beruntun • Fokus ritme rakit burger",
    duration: 165,
    orderInterval: 8.0,
    maxOrders: 5,
    cookTime: 5.4,
    burnTime: 6.6,
    orderTimeMult: 0.88,
    recipePool: ["burger_lettuce", "burger_tomato", "burger_deluxe", "burger_deluxe"],
    stars: [200, 340, 470]
  },
  8: {
    title: "Rush Hour",
    desc: "Antrean hingga 6 • Mayoritas Burger Komplit",
    duration: 170,
    orderInterval: 7.4,
    maxOrders: 6,
    cookTime: 5.3,
    burnTime: 6.2,
    orderTimeMult: 0.84,
    recipePool: ["burger_tomato", "burger_lettuce", "burger_veggie", "burger_deluxe", "burger_deluxe"],
    stars: [220, 370, 520]
  },
  9: {
    title: "Malam Minggu",
    desc: "Ritme cepat • Sabar pelanggan makin tipis",
    duration: 175,
    orderInterval: 6.9,
    maxOrders: 6,
    cookTime: 5.1,
    burnTime: 5.8,
    orderTimeMult: 0.8,
    recipePool: ["burger_lettuce", "burger_tomato", "burger_deluxe", "burger_deluxe", "burger_deluxe"],
    stars: [250, 410, 570]
  },
  10: {
    title: "Master Chef Chaos",
    desc: "Tantangan puncak! Seru disolo, mantap berdua",
    duration: 180,
    orderInterval: 6.3,
    maxOrders: 6,
    cookTime: 5.0,
    burnTime: 5.5,
    orderTimeMult: 0.76,
    recipePool: ["burger_veggie", "burger_lettuce", "burger_tomato", "burger_deluxe", "burger_deluxe", "burger_deluxe"],
    stars: [280, 460, 640]
  }
};

// ===== MAP DAPUR SEIMBANG (10x6) =====
// Atas: 2 Kompor (S) + Meja Kosong ekstra (tanpa piring, roti langsung jadi wadah burger)
// Kiri: Roti (B) & Daging (M) dipisah meja kosong (C)
// Tengah: 3 Meja Pulau (CCC) luas untuk rakit & oper
// Kanan: 4 Ban Berjalan Antar Pesanan (D) sejajar dengan masing-masing pelanggan
// Bawah: Tomat (T), 2 Talenan (K), Selada (L) berjarak, Tong Sampah (X) langsung di lantai
const KITCHEN_LAYOUT = [
  "CSCCCCSCCC",
  "B........D",
  "C..CCC...D",
  "M........D",
  "C........D",
  "CTCKCKCLXC"
];

const ITEM_SPRITES = {
  bun: "bun",
  patty_raw: "patty_raw",
  patty_cooked: "patty_cooked",
  patty_burnt: "patty_burnt",
  tomato_whole: "tomato_whole",
  tomato_sliced: "tomato_sliced",
  lettuce_whole: "lettuce_whole",
  lettuce_sliced: "lettuce_sliced"
};

const CUTTABLE = {
  tomato_whole: "tomato_sliced",
  lettuce_whole: "lettuce_sliced"
};

const BURGER_FILLINGS = new Set(["patty_cooked", "tomato_sliced", "lettuce_sliced"]);

// ===== PROGRES BINTANG LOKAL =====
const STORAGE_KEY = "dapur_duo_stars_v1";
function loadSavedStars() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}
function saveLevelStar(lvl, stars) {
  const data = loadSavedStars();
  if ((data[lvl] || 0) < stars) {
    data[lvl] = stars;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }
}

// ===== AUDIO SFX RINGAN (Web Audio API) =====
class SoundFX {
  constructor() {
    this.ctx = null;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }
  tone(freq, dur = 0.09, type = "sine", vol = 0.08, endFreq = null) {
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  pickup() { this.tone(440, 0.07, "triangle", 0.09, 620); }
  drop()   { this.tone(320, 0.06, "triangle", 0.08, 220); }
  chop()   { this.tone(240, 0.04, "square", 0.04, 150); }
  dash()   { this.tone(520, 0.1, "sine", 0.06, 260); }
  serve() {
    this.tone(523, 0.1, "triangle", 0.1);
    setTimeout(() => this.tone(659, 0.1, "triangle", 0.1), 80);
    setTimeout(() => this.tone(784, 0.16, "triangle", 0.11), 160);
  }
  fail() {
    this.tone(220, 0.14, "sawtooth", 0.08, 150);
  }
}

const sfx = new SoundFX();

// ===== LOADER ASET GAMBAR =====
const ASSET_FILES = {
  chef_blue: "assets/chef_blue.png",
  chef_blue_down: "assets/chef_blue_down.png",
  chef_blue_up: "assets/chef_blue_up.png",
  chef_blue_left: "assets/chef_blue_left.png",
  chef_blue_right: "assets/chef_blue_right.png",
  chef_red: "assets/chef_red.png",
  chef_red_down: "assets/chef_red_down.png",
  chef_red_up: "assets/chef_red_up.png",
  chef_red_left: "assets/chef_red_left.png",
  chef_red_right: "assets/chef_red_right.png",
  floor_tile: "assets/floor_tile.png",
  counter_wood: "assets/counter_wood.png",
  station_crate: "assets/station_crate.png",
  station_delivery: "assets/station_delivery.png",
  station_stove: "assets/station_stove.png",
  station_cutting: "assets/station_cutting.png",
  bun: "assets/bun.png",
  patty_raw: "assets/patty_raw.png",
  patty_cooked: "assets/patty_cooked.png",
  patty_burnt: "assets/patty_burnt.png",
  tomato_whole: "assets/tomato_whole.png",
  tomato_sliced: "assets/tomato_sliced.png",
  lettuce_whole: "assets/lettuce_whole.png",
  lettuce_sliced: "assets/lettuce_sliced.png",
  burger_bun_only: "assets/burger_bun_only.png",
  burger_patty: "assets/burger_patty.png",
  burger_lettuce: "assets/burger_lettuce.png",
  burger_tomato: "assets/burger_tomato.png",
  burger_veggie: "assets/burger_veggie.png",
  burger_patty_lettuce: "assets/burger_patty_lettuce.png",
  burger_patty_tomato: "assets/burger_patty_tomato.png",
  burger_complete: "assets/burger_complete.png",
  trash_bin: "assets/trash_bin.png",
  customer_1: "assets/customer_1.png",
  customer_2: "assets/customer_2.png",
  customer_3: "assets/customer_3.png",
  customer_4: "assets/customer_4.png"
};

const sprites = {};

function loadAllAssets() {
  return Promise.all(
    Object.entries(ASSET_FILES).map(([key, src]) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          sprites[key] = img;
          resolve();
        };
        img.onerror = () => {
          console.warn("Gagal memuat aset:", src);
          resolve();
        };
        img.src = src;
      });
    })
  );
}

// ===== HELPER ITEM & BURGER (TANPA PIRING — ROTI SEBAGAI WADAH) =====
function createItem(type) {
  return { kind: "item", type };
}

function createBurger(contents = ["bun"]) {
  return { kind: "burger", contents: Array.from(new Set(["bun", ...contents])) };
}

function tryAddToBurger(burger, item) {
  if (!burger || burger.kind !== "burger" || !item || item.kind !== "item") return false;
  if (!BURGER_FILLINGS.has(item.type)) return false;
  if (burger.contents.includes(item.type)) return false;
  burger.contents.push(item.type);
  return true;
}

function isBurgerMatchingOrder(burger, order) {
  if (!burger || burger.kind !== "burger" || !burger.contents?.length || !order) return false;
  const rec = RECIPES[order.recipeId];
  if (!rec) return false;
  const sortedBurger = [...burger.contents].sort().join("|");
  const sortedRec = [...rec.ingredients].sort().join("|");
  return sortedBurger === sortedRec;
}

function matchRecipe(burger, orders) {
  if (!burger || burger.kind !== "burger" || !burger.contents?.length) return -1;
  for (let i = 0; i < orders.length; i++) {
    if (isBurgerMatchingOrder(burger, orders[i])) return i;
  }
  return -1;
}

function findMatchingConveyorOrder(burger, orders) {
  if (!burger || burger.kind !== "burger" || !burger.contents?.length) return null;
  for (const ord of orders) {
    const slotInfo = CUSTOMER_SLOTS[ord.slot];
    if (slotInfo && slotInfo.conveyorRow !== null && isBurgerMatchingOrder(burger, ord)) {
      return ord;
    }
  }
  return null;
}

function promoteQueuedOrders() {
  const usedFront = new Set(orders.filter((o) => o.slot < 4).map((o) => o.slot));
  for (const ord of orders) {
    if (ord.slot >= 4) {
      for (let s = 0; s < 4; s++) {
        if (!usedFront.has(s)) {
          ord.slot = s;
          usedFront.add(s);
          break;
        }
      }
    }
  }
}

function getBurgerSpriteKey(contents = []) {
  const hasPatty = contents.includes("patty_cooked");
  const hasLettuce = contents.includes("lettuce_sliced");
  const hasTomato = contents.includes("tomato_sliced");
  if (hasPatty && hasLettuce && hasTomato) return "burger_complete";
  if (hasPatty && hasLettuce) return "burger_patty_lettuce";
  if (hasPatty && hasTomato) return "burger_patty_tomato";
  if (hasPatty) return "burger_patty";
  if (hasLettuce && hasTomato) return "burger_veggie";
  if (hasLettuce) return "burger_lettuce";
  if (hasTomato) return "burger_tomato";
  return "burger_bun_only";
}

// ===== DOM ELEMENTS =====
const lobbyScreen = document.getElementById("lobbyScreen");
const waitingScreen = document.getElementById("waitingScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");
const rotateHint = document.getElementById("rotateHint");
const dismissRotateBtn = document.getElementById("dismissRotateBtn");

const levelGrid = document.getElementById("levelGrid");
const levelInfoBox = document.getElementById("levelInfoBox");
const botToggleCheckbox = document.getElementById("botToggleCheckbox");
const playSoloBtn = document.getElementById("playSoloBtn");
const createRoomBtn = document.getElementById("createRoomBtn");
const joinRoomBtn = document.getElementById("joinRoomBtn");
const playerNameInput = document.getElementById("playerNameInput");
const roomCodeInput = document.getElementById("roomCodeInput");
const mpStatus = document.getElementById("mpStatus");

const waitingLevelBadge = document.getElementById("waitingLevelBadge");
const displayRoomCode = document.getElementById("displayRoomCode");
const waitingSubtitle = document.getElementById("waitingSubtitle");
const slotP1 = document.getElementById("slotP1");
const slotP2 = document.getElementById("slotP2");
const slotP1Name = document.getElementById("slotP1Name");
const slotP2Name = document.getElementById("slotP2Name");
const copyCodeBtn = document.getElementById("copyCodeBtn");
const startOnlineBtn = document.getElementById("startOnlineBtn");
const leaveRoomBtn = document.getElementById("leaveRoomBtn");

const ordersBar = document.getElementById("ordersBar");
const hudLevelLabel = document.getElementById("hudLevelLabel");
const scoreValue = document.getElementById("scoreValue");
const comboPill = document.getElementById("comboPill");
const comboValue = document.getElementById("comboValue");
const timerValue = document.getElementById("timerValue");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const exitGameBtn = document.getElementById("exitGameBtn");
const toastMsg = document.getElementById("toastMsg");

const btnInteract = document.getElementById("btnInteract");
const btnInteractLabel = document.getElementById("btnInteractLabel");
const btnCut = document.getElementById("btnCut");
const btnDash = document.getElementById("btnDash");
const joystickZone = document.getElementById("joystickZone");
const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

const resultModeBadge = document.getElementById("resultModeBadge");
const resultStars = document.getElementById("resultStars");
const resultScore = document.getElementById("resultScore");
const resultServed = document.getElementById("resultServed");
const resultFailed = document.getElementById("resultFailed");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const replayBtn = document.getElementById("replayBtn");
const backLobbyBtn = document.getElementById("backLobbyBtn");

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

// ===== STATE APLIKASI =====
const coop = new FirebaseCoopClient();
let selectedLevel = 1;
let gameMode = "solo"; // "solo" | "online"
let myRole = "p1";     // "p1" | "p2"
let running = false;
let rotateDismissed = false;
let botEnabled = true;
const botState = { task: null, path: [], thinkCooldown: 0 };

let stations = {};
let orders = [];
let customerActors = [];
let lastSpawnedCustId = 0;
let lastKnownServedCount = 0;
let particles = [];
let floatingTexts = [];
let score = 0;
let combo = 0;
let servedCount = 0;
let failedCount = 0;
let timeLeft = 120;
let orderSpawnTimer = 0;
let nextOrderSeq = 1;
let lastWorldSync = 0;
let lastHudRender = 0;

const players = {
  p1: {
    name: "Chef 1",
    x: 160,
    y: 224,
    targetX: 160,
    targetY: 224,
    dirX: 0,
    dirY: 1,
    holding: null,
    dashTimer: 0,
    dashCooldown: 0,
    active: true,
    moving: false
  },
  p2: {
    name: "Chef 2",
    x: 480,
    y: 224,
    targetX: 480,
    targetY: 224,
    dirX: 0,
    dirY: 1,
    holding: null,
    dashTimer: 0,
    dashCooldown: 0,
    active: false,
    moving: false
  }
};

// ===== RENDER GRID 10 LEVEL =====
function renderLevelGrid() {
  const saved = loadSavedStars();
  levelGrid.innerHTML = "";
  for (let i = 1; i <= 10; i++) {
    const btn = document.createElement("button");
    btn.className = `lvl-chip ${i === selectedLevel ? "active" : ""}`;
    const s = saved[i] || 0;
    const starsStr = "★".repeat(s) + "☆".repeat(3 - s);
    btn.innerHTML = `<span class="lvl-num">${i}</span><span class="lvl-stars">${starsStr}</span>`;
    btn.addEventListener("click", () => {
      selectedLevel = i;
      renderLevelGrid();
    });
    levelGrid.appendChild(btn);
  }

  const cfg = LEVELS[selectedLevel];
  levelInfoBox.innerHTML = `<strong>Level ${selectedLevel}: ${cfg.title}</strong>${cfg.desc} • ${cfg.duration} dtk (★ ${cfg.stars.join(" / ")})`;
  playSoloBtn.textContent = `🍳 Main Solo Level ${selectedLevel}`;
}

// ===== INPUT (KEYBOARD + FLOATING JOYSTICK "WHERE THE TOUCH BEGINS") =====
const keys = {};
const input = {
  joyX: 0,
  joyY: 0,
  joyOriginX: 0,
  joyOriginY: 0,
  joyTouchId: null,
  cutTouchActive: false
};

window.addEventListener("keydown", (e) => {
  if (!running) return;
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === "e" || k === " ") {
    e.preventDefault();
    triggerInteract();
  } else if (k === "shift") {
    triggerDash();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

function startFloatingJoystick(clientX, clientY) {
  input.joyOriginX = clientX;
  input.joyOriginY = clientY;
  joystickBase.style.left = `${clientX}px`;
  joystickBase.style.top = `${clientY}px`;
  joystickBase.classList.remove("hidden-joy");
  joystickKnob.style.transform = "translate(0px, 0px)";
  input.joyX = 0;
  input.joyY = 0;
}

function moveFloatingJoystick(clientX, clientY) {
  const maxR = 44;
  let dx = clientX - input.joyOriginX;
  let dy = clientY - input.joyOriginY;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  if (dist < 6) {
    input.joyX = 0;
    input.joyY = 0;
  } else {
    input.joyX = dx / maxR;
    input.joyY = dy / maxR;
  }
}

function resetFloatingJoystick() {
  input.joyTouchId = null;
  input.joyX = 0;
  input.joyY = 0;
  joystickKnob.style.transform = "translate(0px, 0px)";
  joystickBase.classList.add("hidden-joy");
}

joystickZone.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (input.joyTouchId !== null) return;
  const t = e.changedTouches[0];
  input.joyTouchId = t.identifier;
  startFloatingJoystick(t.clientX, t.clientY);
}, { passive: false });

joystickZone.addEventListener("touchmove", (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === input.joyTouchId) {
      moveFloatingJoystick(t.clientX, t.clientY);
    }
  }
}, { passive: false });

const endJoy = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === input.joyTouchId) resetFloatingJoystick();
  }
};
joystickZone.addEventListener("touchend", endJoy);
joystickZone.addEventListener("touchcancel", endJoy);

// Tombol sentuh kanan (multi-touch aman)
btnInteract.addEventListener("touchstart", (e) => {
  e.preventDefault();
  btnInteract.classList.add("pressed");
  triggerInteract();
}, { passive: false });
btnInteract.addEventListener("touchend", () => btnInteract.classList.remove("pressed"));
btnInteract.addEventListener("mousedown", () => triggerInteract());

btnCut.addEventListener("touchstart", (e) => {
  e.preventDefault();
  input.cutTouchActive = true;
  btnCut.classList.add("pressed");
}, { passive: false });
btnCut.addEventListener("touchend", () => {
  input.cutTouchActive = false;
  btnCut.classList.remove("pressed");
});
btnCut.addEventListener("touchcancel", () => {
  input.cutTouchActive = false;
  btnCut.classList.remove("pressed");
});
btnCut.addEventListener("mousedown", () => { input.cutTouchActive = true; });
window.addEventListener("mouseup", () => { input.cutTouchActive = false; });

btnDash.addEventListener("touchstart", (e) => {
  e.preventDefault();
  btnDash.classList.add("pressed");
  triggerDash();
}, { passive: false });
btnDash.addEventListener("touchend", () => btnDash.classList.remove("pressed"));
btnDash.addEventListener("mousedown", () => triggerDash());

// ===== INISIALISASI DAPUR & LEVEL =====
function buildStations() {
  stations = {};
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = KITCHEN_LAYOUT[r][c];
      if (ch === ".") continue;
      const key = `${c}_${r}`;
      const typeMap = {
        C: "counter",
        B: "crate_bun",
        M: "crate_patty",
        T: "crate_tomato",
        L: "crate_lettuce",
        K: "cutting",
        S: "stove",
        D: "delivery",
        X: "trash"
      };
      stations[key] = {
        col: c,
        row: r,
        type: typeMap[ch] || "counter",
        item: null,
        progress: 0
      };
    }
  }
}

function spawnOrder() {
  const cfg = LEVELS[selectedLevel];
  if (orders.length >= cfg.maxOrders) return;
  const recipeId = cfg.recipePool[Math.floor(Math.random() * cfg.recipePool.length)];
  const rec = RECIPES[recipeId];
  const dur = Math.round(rec.duration * (cfg.orderTimeMult || 1));

  // Pilih karakter pelanggan acak (hindari sama persis berturut-turut)
  let custId = 1 + Math.floor(Math.random() * 4);
  if (custId === lastSpawnedCustId) custId = (custId % 4) + 1;
  lastSpawnedCustId = custId;

  // Cari slot antrean kosong terdekat ke conveyor
  const usedSlots = new Set(orders.map((o) => o.slot));
  let slot = 0;
  for (let s = 0; s < CUSTOMER_SLOTS.length; s++) {
    if (!usedSlots.has(s)) {
      slot = s;
      break;
    }
  }

  orders.push({
    id: nextOrderSeq++,
    recipeId,
    timeLeft: dur,
    maxTime: dur,
    custId,
    slot
  });
  syncCustomerActorsFromOrders();
}

function markCustomerLeaving(orderId, outcome, burgerKey = null) {
  const actor = customerActors.find((a) => a.orderId === orderId && (a.state === "walking_in" || a.state === "waiting"));
  if (!actor) return;
  actor.state = outcome === "happy" ? "leaving_happy" : "leaving_angry";
  actor.facing = "right";
  actor.servedBurgerKey = burgerKey;
  actor.targetX = CANVAS_W + 52;
  actor.targetY = actor.y;
  actor.leaveTimer = 0;
  if (outcome === "happy") {
    spawnBurst(actor.x, actor.y - 24, "#ff7eb6", 8);
  } else {
    spawnBurst(actor.x, actor.y - 24, "#ff4d4d", 8);
  }
}

function syncCustomerActorsFromOrders() {
  const activeOrderIds = new Set(orders.map((o) => o.id));
  const servedIncreased = servedCount > lastKnownServedCount;
  lastKnownServedCount = servedCount;

  // 1. Jika ada aktor yang order-nya hilang (mis. di sisi Client 2P), jalankan animasi pergi
  for (const actor of customerActors) {
    if ((actor.state === "walking_in" || actor.state === "waiting") && !activeOrderIds.has(actor.orderId)) {
      const rec = RECIPES[actor.recipeId];
      const bKey = rec ? getBurgerSpriteKey(rec.ingredients) : "burger_patty";
      markCustomerLeaving(actor.orderId, servedIncreased ? "happy" : "angry", servedIncreased ? bKey : null);
    }
  }

  // 2. Pastikan setiap pesanan aktif punya aktor pelanggan (spawn dari luar layar kanan!)
  for (let i = 0; i < orders.length; i++) {
    const ord = orders[i];
    const slotIdx = typeof ord.slot === "number" ? ord.slot : (i % CUSTOMER_SLOTS.length);
    const slotPos = CUSTOMER_SLOTS[slotIdx] || CUSTOMER_SLOTS[0];
    let actor = customerActors.find((a) => a.orderId === ord.id);
    if (!actor) {
      // Mulai dari luar layar sebelah kanan agar pelanggan berjalan masuk mendekati conveyor
      const startX = CANVAS_W + 38 + (i * 22);
      const startY = Math.max(76, Math.min(CANVAS_H - 64, slotPos.y + (Math.random() * 26 - 13)));
      actor = {
        orderId: ord.id,
        custId: ord.custId || ((ord.id % 4) + 1),
        recipeId: ord.recipeId,
        slot: slotIdx,
        x: startX,
        y: startY,
        targetX: slotPos.x,
        targetY: slotPos.y,
        state: "walking_in",
        facing: "left",
        servedBurgerKey: null,
        timeRatio: 1,
        bobPhase: Math.random() * Math.PI * 2,
        leaveTimer: 0
      };
      customerActors.push(actor);
    } else {
      actor.targetX = slotPos.x;
      actor.targetY = slotPos.y;
      actor.timeRatio = Math.max(0, Math.min(1, ord.timeLeft / (ord.maxTime || 1)));
    }
  }
}

function updateCustomerActors(dt) {
  syncCustomerActorsFromOrders();

  for (let i = customerActors.length - 1; i >= 0; i--) {
    const a = customerActors[i];
    a.bobPhase += dt * (a.state === "waiting" ? (a.timeRatio < 0.28 ? 11 : 3.6) : 10);

    if (a.state === "walking_in") {
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);
      const speed = 108;
      if (dist <= 3) {
        a.x = a.targetX;
        a.y = a.targetY;
        a.state = "waiting";
        a.facing = "left";
      } else {
        a.x += (dx / dist) * speed * dt;
        a.y += (dy / dist) * speed * dt;
        a.facing = dx > 1 ? "right" : "left";
      }
    } else if (a.state === "waiting") {
      // Jika slot maju (misalnya antrean belakang maju ke depan), berjalan pelan ke slot baru
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const speed = 78;
        a.x += (dx / dist) * speed * dt;
        a.y += (dy / dist) * speed * dt;
      }
      a.facing = "left";
    } else if (a.state === "leaving_happy" || a.state === "leaving_angry") {
      a.leaveTimer += dt;
      const speed = a.state === "leaving_happy" ? 122 : 155;
      a.x += speed * dt;
      a.facing = "right";
      if (a.x > CANVAS_W + 46 || a.leaveTimer > 4.5) {
        customerActors.splice(i, 1);
      }
    }
  }
}

function resetMatchState(levelNum, isOnline) {
  selectedLevel = levelNum;
  const cfg = LEVELS[selectedLevel];
  buildStations();
  orders = [];
  customerActors = [];
  lastSpawnedCustId = 0;
  lastKnownServedCount = 0;
  particles = [];
  floatingTexts = [];
  score = 0;
  combo = 0;
  servedCount = 0;
  failedCount = 0;
  timeLeft = cfg.duration;
  orderSpawnTimer = 2.0;
  nextOrderSeq = 1;
  resetFloatingJoystick();

  players.p1.x = 160;
  players.p1.y = 224;
  players.p1.targetX = 160;
  players.p1.targetY = 224;
  players.p1.dirX = 0;
  players.p1.dirY = 1;
  players.p1.holding = null;
  players.p1.active = true;
  players.p1.moving = false;

  players.p2.x = 480;
  players.p2.y = 224;
  players.p2.targetX = 480;
  players.p2.targetY = 224;
  players.p2.dirX = 0;
  players.p2.dirY = 1;
  players.p2.holding = null;
  const useBot = !isOnline && botEnabled;
  players.p2.active = isOnline || useBot;
  players.p2.name = useBot ? "BOT" : players.p2.name;
  players.p2.moving = false;
  botState.task = null;
  botState.path = [];
  botState.thinkCooldown = 0.6;

  hudLevelLabel.textContent = `LV ${selectedLevel}`;
  spawnOrder();
  spawnOrder();
  renderOrdersHud();
  updateStatsHud();
}

function exportWorldState() {
  return {
    score,
    combo,
    servedCount,
    failedCount,
    timeLeft: Number(timeLeft.toFixed(1)),
    orders,
    stations
  };
}

function applyWorldState(world) {
  if (!world) return;
  score = world.score ?? score;
  combo = world.combo ?? combo;
  servedCount = world.servedCount ?? servedCount;
  failedCount = world.failedCount ?? failedCount;
  timeLeft = world.timeLeft ?? timeLeft;
  orders = Array.isArray(world.orders) ? world.orders : [];
  if (world.stations) {
    for (const [k, st] of Object.entries(world.stations)) {
      if (stations[k]) {
        stations[k].item = st.item || null;
        stations[k].progress = st.progress || 0;
      }
    }
  }
}

// ===== DETEKSI MEJA TARGET DI DEPAN KARAKTER =====
function getTargetTile(p) {
  const reach = 42;
  const tx = Math.floor((p.x + p.dirX * reach) / TILE);
  const ty = Math.floor((p.y + p.dirY * reach) / TILE);
  const key = `${tx}_${ty}`;
  if (stations[key]) return { key, st: stations[key] };

  const cx = Math.floor(p.x / TILE);
  const cy = Math.floor(p.y / TILE);
  const cand = [
    [cx + Math.round(p.dirX), cy + Math.round(p.dirY)],
    [cx + Math.sign(p.dirX), cy],
    [cx, cy + Math.sign(p.dirY)]
  ];
  for (const [c, r] of cand) {
    const k = `${c}_${r}`;
    if (stations[k]) return { key: k, st: stations[k] };
  }
  return null;
}

// ===== LOGIKA INTERAKSI (HOST / SOLO) =====
function processInteract(role, tileKey) {
  const p = players[role];
  const st = stations[tileKey];
  if (!p || !st) return false;

  const held = p.holding;
  const stItem = st.item;

  // 1. Tempat Sampah
  if (st.type === "trash") {
    if (held) {
      p.holding = null;
      sfx.drop();
      spawnBurst(st.col * TILE + 32, st.row * TILE + 32, "#8c7a6b", 8);
      return true;
    }
    return false;
  }

  // 2. Conveyor Belt Antar Pesanan (harus sesuai pelanggan di baris conveyor tersebut!)
  if (st.type === "delivery") {
    if (held && held.kind === "burger") {
      const idx = orders.findIndex((o) => CUSTOMER_SLOTS[o.slot]?.conveyorRow === st.row);
      if (idx < 0) {
        sfx.fail();
        addFloatingText(st.col * TILE + 32, st.row * TILE + 12, "Kosong!", "#ff9f1c");
        return false;
      }
      const ord = orders[idx];
      if (isBurgerMatchingOrder(held, ord)) {
        const rec = RECIPES[ord.recipeId];
        combo += 1;
        const bonus = Math.min(combo - 1, 4) * 10;
        const gained = rec.points + bonus;
        score += gained;
        servedCount += 1;
        lastKnownServedCount = servedCount;
        const servedKey = getBurgerSpriteKey(held.contents);
        markCustomerLeaving(ord.id, "happy", servedKey);
        orders.splice(idx, 1);
        promoteQueuedOrders();
        p.holding = null;
        sfx.serve();
        addFloatingText(st.col * TILE + 32, st.row * TILE + 12, `+${gained}`, "#2cc96b");
        spawnBurst(st.col * TILE + 32, st.row * TILE + 32, "#ffd166", 16);
        if (orders.length === 0) spawnOrder();
        return true;
      } else {
        combo = 0;
        sfx.fail();
        addFloatingText(st.col * TILE + 32, st.row * TILE + 12, "Salah Pelanggan!", "#ff4d4d");
        return false;
      }
    }
    return false;
  }

  // 3. Kotak Roti (langsung jadi wadah rakitan burger!)
  if (st.type === "crate_bun") {
    if (!held) {
      p.holding = createBurger(["bun"]);
      sfx.pickup();
      return true;
    }
    if (held.kind === "item" && BURGER_FILLINGS.has(held.type)) {
      p.holding = createBurger(["bun", held.type]);
      sfx.pickup();
      return true;
    }
    return false;
  }

  // 4. Kotak Bahan Lain (Daging, Tomat, Selada)
  const crateMap = {
    crate_patty: "patty_raw",
    crate_tomato: "tomato_whole",
    crate_lettuce: "lettuce_whole"
  };
  if (crateMap[st.type]) {
    if (!held) {
      p.holding = createItem(crateMap[st.type]);
      sfx.pickup();
      return true;
    }
    return false;
  }

  // 5. Kompor (Stove)
  if (st.type === "stove") {
    if (!stItem && held && held.kind === "item" && held.type === "patty_raw") {
      st.item = held;
      st.progress = 0;
      p.holding = null;
      sfx.drop();
      return true;
    }
    if (stItem && !held) {
      p.holding = stItem;
      st.item = null;
      st.progress = 0;
      sfx.pickup();
      return true;
    }
    if (stItem && held && held.kind === "burger" && stItem.kind === "item" && stItem.type === "patty_cooked") {
      if (tryAddToBurger(held, stItem)) {
        st.item = null;
        st.progress = 0;
        sfx.pickup();
        return true;
      }
    }
    return false;
  }

  // 6. Talenan (Cutting) & Meja Kosong (Counter)
  if (st.type === "counter" || st.type === "cutting") {
    if (!stItem && held) {
      st.item = held;
      st.progress = 0;
      p.holding = null;
      sfx.drop();
      return true;
    }
    if (stItem && !held) {
      p.holding = stItem;
      st.item = null;
      st.progress = 0;
      sfx.pickup();
      return true;
    }
    if (held && held.kind === "burger" && stItem && stItem.kind === "item") {
      if (tryAddToBurger(held, stItem)) {
        st.item = null;
        st.progress = 0;
        sfx.pickup();
        return true;
      }
    }
    if (stItem && stItem.kind === "burger" && held && held.kind === "item") {
      if (tryAddToBurger(stItem, held)) {
        p.holding = null;
        sfx.drop();
        return true;
      }
    }
  }

  return false;
}

function processCutTick(tileKey, dt) {
  const st = stations[tileKey];
  if (!st || st.type !== "cutting" || !st.item || st.item.kind !== "item") return false;
  const nextType = CUTTABLE[st.item.type];
  if (!nextType) return false;

  const prevStep = Math.floor(st.progress * 5);
  st.progress += dt / 1.3;
  const curStep = Math.floor(st.progress * 5);
  if (curStep > prevStep) {
    sfx.chop();
    spawnBurst(st.col * TILE + 32, st.row * TILE + 32, st.item.type.includes("tomato") ? "#ff595e" : "#70e000", 4);
  }
  if (st.progress >= 1) {
    st.item = createItem(nextType);
    st.progress = 0;
    sfx.pickup();
  }
  return true;
}

function triggerInteract() {
  if (!running) return;
  const p = players[myRole];
  const target = getTargetTile(p);
  if (!target) return;

  if (gameMode === "online" && myRole === "p2") {
    coop.sendClientAction("interact", target.st.col, target.st.row);
    sfx.pickup();
  } else {
    const changed = processInteract(myRole, target.key);
    if (changed && gameMode === "online") {
      coop.syncMyPosition(p, true);
      coop.syncWorldState(exportWorldState());
    }
  }
}

function triggerDash() {
  if (!running) return;
  const p = players[myRole];
  if (p.dashCooldown > 0) return;
  p.dashTimer = 0.16;
  p.dashCooldown = 0.72;
  sfx.dash();
  spawnBurst(p.x, p.y + 12, "#ffffff", 6);
}

// ===== PARTIKEL & TEKS MELAYANG =====
function spawnBurst(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 30 + Math.random() * 80;
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      size: 3 + Math.random() * 4,
      color
    });
  }
}

function addFloatingText(x, y, text, color) {
  floatingTexts.push({ x, y, text, color, life: 1.0 });
}

// ===== GERAK & COLLISION =====
function isWalkable(x, y) {
  const rx = 18;
  const rTop = 14;
  const rBottom = 22;
  const corners = [
    [x - rx, y - rTop],
    [x + rx, y - rTop],
    [x - rx, y + rBottom],
    [x + rx, y + rBottom]
  ];
  for (const [cx, cy] of corners) {
    const col = Math.floor(cx / TILE);
    const row = Math.floor(cy / TILE);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
    if (KITCHEN_LAYOUT[row][col] !== ".") return false;
  }
  return true;
}

function updateLocalPlayer(dt) {
  const p = players[myRole];
  let mx = input.joyX;
  let my = input.joyY;

  if (keys["w"] || keys["arrowup"]) my -= 1;
  if (keys["s"] || keys["arrowdown"]) my += 1;
  if (keys["a"] || keys["arrowleft"]) mx -= 1;
  if (keys["d"] || keys["arrowright"]) mx += 1;

  const mag = Math.hypot(mx, my);
  if (mag > 0.05) {
    mx /= Math.max(1, mag);
    my /= Math.max(1, mag);
    p.dirX = mx / Math.hypot(mx, my);
    p.dirY = my / Math.hypot(mx, my);
    p.moving = true;
  } else {
    mx = 0;
    my = 0;
    p.moving = false;
  }

  if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

  const speed = p.dashTimer > 0 ? 420 : 215;
  const nx = p.x + mx * speed * dt;
  const ny = p.y + my * speed * dt;

  if (isWalkable(nx, p.y)) p.x = nx;
  if (isWalkable(p.x, ny)) p.y = ny;

  const isCuttingNow = Boolean(keys["f"] || input.cutTouchActive);
  if (isCuttingNow) {
    const target = getTargetTile(p);
    if (target && target.st.type === "cutting") {
      if (gameMode === "online" && myRole === "p2") {
        if (!p._lastCutSend || performance.now() - p._lastCutSend > 140) {
          p._lastCutSend = performance.now();
          coop.sendClientAction("cut", target.st.col, target.st.row);
        }
      } else {
        processCutTick(target.key, dt);
      }
    }
  }

  updateContextualButton(p);

  if (gameMode === "online") {
    coop.syncMyPosition(p);
  }
}

function updateContextualButton(p) {
  const target = getTargetTile(p);
  if (!target) {
    btnInteractLabel.textContent = p.holding ? "TARUH" : "AMBIL";
    return;
  }
  const st = target.st;
  if (st.type === "delivery") btnInteractLabel.textContent = "SAJI";
  else if (st.type === "trash") btnInteractLabel.textContent = "BUANG";
  else if (st.type === "stove" && !st.item && p.holding?.type === "patty_raw") btnInteractLabel.textContent = "MASAK";
  else if (st.type === "crate_bun" && p.holding?.kind === "item" && BURGER_FILLINGS.has(p.holding.type)) btnInteractLabel.textContent = "GABUNG";
  else if (p.holding && st.item) btnInteractLabel.textContent = "GABUNG";
  else if (p.holding) btnInteractLabel.textContent = "TARUH";
  else btnInteractLabel.textContent = "AMBIL";
}

function updateRemotePlayer(dt) {
  if (gameMode !== "online") return;
  const remoteRole = myRole === "p1" ? "p2" : "p1";
  const rp = players[remoteRole];
  if (!rp.active) return;
  const lerpFactor = Math.min(1, dt * 14);
  const moveDist = Math.hypot(rp.targetX - rp.x, rp.targetY - rp.y);
  rp.moving = moveDist > 1.5;
  rp.x += (rp.targetX - rp.x) * lerpFactor;
  rp.y += (rp.targetY - rp.y) * lerpFactor;
}

// ===== SIMULASI DUNIA (SOLO & HOST) =====
function updateWorldSimulation(dt) {
  const cfg = LEVELS[selectedLevel];

  timeLeft = Math.max(0, timeLeft - dt);
  if (timeLeft <= 0) {
    endMatch();
    return;
  }

  orderSpawnTimer -= dt;
  if (orderSpawnTimer <= 0) {
    spawnOrder();
    orderSpawnTimer = cfg.orderInterval;
  }

  for (let i = orders.length - 1; i >= 0; i--) {
    orders[i].timeLeft -= dt;
    if (orders[i].timeLeft <= 0) {
      markCustomerLeaving(orders[i].id, "angry");
      orders.splice(i, 1);
      promoteQueuedOrders();
      failedCount += 1;
      combo = 0;
      score = Math.max(0, score - 15);
      sfx.fail();
      showToast("Pesanan hangus! (-15 skor)");
    }
  }

  for (const st of Object.values(stations)) {
    if (st.type === "stove" && st.item && st.item.kind === "item") {
      if (st.item.type === "patty_raw") {
        st.progress += dt / cfg.cookTime;
        if (Math.random() < dt * 4) {
          spawnBurst(st.col * TILE + 32, st.row * TILE + 26, "rgba(255,255,255,0.7)", 1);
        }
        if (st.progress >= 1) {
          st.item = createItem("patty_cooked");
          st.progress = 0;
          sfx.pickup();
        }
      } else if (st.item.type === "patty_cooked") {
        st.progress += dt / cfg.burnTime;
        if (st.progress > 0.45 && Math.random() < dt * 6) {
          spawnBurst(st.col * TILE + 32, st.row * TILE + 24, "#555555", 1);
        }
        if (st.progress >= 1) {
          st.item = createItem("patty_burnt");
          st.progress = 0;
          sfx.fail();
          addFloatingText(st.col * TILE + 32, st.row * TILE + 10, "GOSONG!", "#ff4d4d");
        }
      }
    }
  }

  if (gameMode === "online" && myRole === "p1") {
    const now = performance.now();
    if (now - lastWorldSync > 200) {
      lastWorldSync = now;
      coop.syncWorldState(exportWorldState());
    }
  }
}


// ===== AI BOT PARTNER (PENGGANTI PLAYER 2 SAAT MAIN SOLO) =====
function findBotPath(startCol, startRow, targetStation) {
  // Cari tile lantai ('.') yang bersebelahan langsung dengan stasiun tujuan
  const goals = [];
  for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const nc = targetStation.col + dc;
    const nr = targetStation.row + dr;
    if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && KITCHEN_LAYOUT[nr][nc] === ".") {
      goals.push(`${nc}_${nr}`);
    }
  }
  if (!goals.length) return null;
  const goalSet = new Set(goals);
  const startKey = `${startCol}_${startRow}`;
  if (goalSet.has(startKey)) return [];

  const queue = [[startCol, startRow]];
  const prev = new Map([[startKey, null]]);
  let foundKey = null;

  while (queue.length > 0) {
    const [c, r] = queue.shift();
    for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (KITCHEN_LAYOUT[nr][nc] !== ".") continue;
      const nk = `${nc}_${nr}`;
      if (prev.has(nk)) continue;
      prev.set(nk, `${c}_${r}`);
      if (goalSet.has(nk)) {
        foundKey = nk;
        break;
      }
      queue.push([nc, nr]);
    }
    if (foundKey) break;
  }

  if (!foundKey) return null;
  const path = [];
  let cur = foundKey;
  while (cur && cur !== startKey) {
    const [cc, rr] = cur.split("_").map(Number);
    path.unshift({ x: cc * TILE + TILE / 2, y: rr * TILE + TILE / 2 });
    cur = prev.get(cur);
  }
  return path;
}

function findStation(predicate) {
  let best = null;
  let bestDist = Infinity;
  const bot = players.p2;
  for (const [key, st] of Object.entries(stations)) {
    if (!predicate(st, key)) continue;
    const d = Math.hypot(st.col * TILE + 32 - bot.x, st.row * TILE + 32 - bot.y);
    if (d < bestDist) {
      bestDist = d;
      best = { key, st };
    }
  }
  return best;
}

function countAvailableItem(itemType) {
  let n = 0;
  for (const st of Object.values(stations)) {
    if (st.item?.kind === "item" && st.item.type === itemType) n++;
  }
  if (players.p1.holding?.kind === "item" && players.p1.holding.type === itemType) n++;
  if (players.p2.holding?.kind === "item" && players.p2.holding.type === itemType) n++;
  return n;
}

function decideBotTask() {
  const bot = players.p2;
  const held = bot.holding;

  // A. Jika bot sedang memegang barang -> tuntaskan tujuannya dulu
  if (held) {
    // 1. Pegang burger (roti / rakitan burger)
    if (held.kind === "burger") {
      const matchedOrd = findMatchingConveyorOrder(held, orders);
      if (matchedOrd) {
        const targetRow = CUSTOMER_SLOTS[matchedOrd.slot].conveyorRow;
        const deliv = findStation((s) => s.type === "delivery" && s.row === targetRow);
        if (deliv) return { action: "interact", target: deliv };
      }
      // Cari pesanan aktif yang cocok dengan isi burger saat ini
      const targetOrd = orders.find((o) => {
        const r = RECIPES[o.recipeId];
        return r && held.contents.every((c) => r.ingredients.includes(c));
      });
      if (targetOrd) {
        const rec = RECIPES[targetOrd.recipeId];
        const missing = rec.ingredients.filter((ing) => !held.contents.includes(ing));
        for (const ing of missing) {
          const readySt = findStation((s) => s.item?.kind === "item" && s.item.type === ing);
          if (readySt) return { action: "interact", target: readySt };
        }
      }
      // Taruh burger di meja kosong tengah/counter agar tidak mengganggu
      const emptyCounter = findStation((s) => s.type === "counter" && !s.item && s.row === 2)
        || findStation((s) => s.type === "counter" && !s.item);
      if (emptyCounter) return { action: "interact", target: emptyCounter };
    }

    // 2. Pegang daging gosong -> buang ke tong sampah
    if (held.kind === "item" && held.type === "patty_burnt") {
      const trash = findStation((s) => s.type === "trash");
      if (trash) return { action: "interact", target: trash };
    }

    // 3. Pegang daging mentah -> taruh di kompor kosong
    if (held.kind === "item" && held.type === "patty_raw") {
      const stove = findStation((s) => s.type === "stove" && !s.item);
      if (stove) return { action: "interact", target: stove };
    }

    // 4. Pegang sayur utuh -> taruh di talenan kosong
    if (held.kind === "item" && CUTTABLE[held.type]) {
      const board = findStation((s) => s.type === "cutting" && !s.item);
      if (board) return { action: "interact", target: board };
    }

    // 5. Pegang bahan siap saji -> gabung ke burger di meja jika cocok pesanan, atau taruh di meja tengah
    if (held.kind === "item" && BURGER_FILLINGS.has(held.type)) {
      const burgerSt = findStation((s) => {
        if (s.item?.kind !== "burger" || s.item.contents.includes(held.type)) return false;
        const nextContents = [...s.item.contents, held.type];
        return orders.some((o) => {
          const r = RECIPES[o.recipeId];
          return r && nextContents.every((c) => r.ingredients.includes(c));
        });
      });
      if (burgerSt) return { action: "interact", target: burgerSt };
      const midCounter = findStation((s) => s.type === "counter" && !s.item && s.row === 2)
        || findStation((s) => s.type === "counter" && !s.item);
      if (midCounter) return { action: "interact", target: midCounter };
    }

    // Fallback: taruh di meja kosong mana saja
    const anyEmpty = findStation((s) => s.type === "counter" && !s.item);
    if (anyEmpty) return { action: "interact", target: anyEmpty };
    return null;
  }

  // B. Tangan bot kosong -> pilih tugas prioritas tertinggi
  // 1. Selamatkan daging matang di kompor sebelum gosong / bersihkan daging gosong
  const urgentStove = findStation(
    (s) => s.type === "stove" && s.item?.kind === "item" &&
      (s.item.type === "patty_burnt" || (s.item.type === "patty_cooked" && s.progress > 0.25))
  );
  if (urgentStove) return { action: "interact", target: urgentStove };

  // 2. Ambil burger yang sudah jadi sesuai pesanan pelanggan di conveyor untuk langsung diantar
  const readyBurger = findStation((s) => s.item?.kind === "burger" && Boolean(findMatchingConveyorOrder(s.item, orders)));
  if (readyBurger) return { action: "interact", target: readyBurger };

  // 3. Potong sayur yang sudah ada di atas talenan
  const uncutBoard = findStation((s) => s.type === "cutting" && s.item?.kind === "item" && CUTTABLE[s.item.type]);
  if (uncutBoard) return { action: "cut", target: uncutBoard };

  // 4. Cek kebutuhan pesanan aktif
  const needed = { patty_cooked: 0, tomato_sliced: 0, lettuce_sliced: 0 };
  for (const ord of orders) {
    const rec = RECIPES[ord.recipeId];
    if (!rec) continue;
    for (const ing of rec.ingredients) {
      if (ing in needed) needed[ing]++;
    }
  }

  // 5. Masak daging mentah jika kompor kosong dan stok daging matang kurang
  const rawCooking = Object.values(stations).filter((s) => s.type === "stove" && s.item?.type === "patty_raw").length;
  if (needed.patty_cooked > countAvailableItem("patty_cooked") + rawCooking) {
    const emptyStove = findStation((s) => s.type === "stove" && !s.item);
    const meatCrate = findStation((s) => s.type === "crate_patty");
    if (emptyStove && meatCrate) return { action: "interact", target: meatCrate };
  }

  // 6. Ambil & potong tomat/selada jika stok potongan kurang
  const emptyBoard = findStation((s) => s.type === "cutting" && !s.item);
  if (emptyBoard) {
    if (needed.tomato_sliced > countAvailableItem("tomato_sliced")) {
      const tCrate = findStation((s) => s.type === "crate_tomato");
      if (tCrate) return { action: "interact", target: tCrate };
    }
    if (needed.lettuce_sliced > countAvailableItem("lettuce_sliced")) {
      const lCrate = findStation((s) => s.type === "crate_lettuce");
      if (lCrate) return { action: "interact", target: lCrate };
    }
  }

  // 7. Jika bahan untuk pesanan pertama sudah siap, ambil roti/burger setengah jadi untuk merakit & antar!
  const firstOrd = orders[0];
  if (firstOrd) {
    const rec = RECIPES[firstOrd.recipeId];
    const existingBurger = findStation((s) => {
      if (s.item?.kind !== "burger") return false;
      if (!s.item.contents.every((c) => rec.ingredients.includes(c))) return false;
      const missing = rec.ingredients.filter((ing) => !s.item.contents.includes(ing));
      return missing.every((ing) => countAvailableItem(ing) > 0);
    });
    if (existingBurger) return { action: "interact", target: existingBurger };

    const readyToAssemble = rec.ingredients.every((ing) => ing === "bun" || countAvailableItem(ing) > 0);
    if (readyToAssemble) {
      const bunCrate = findStation((s) => s.type === "crate_bun");
      if (bunCrate) return { action: "interact", target: bunCrate };
    }
  }

  return null;
}

function updateBotPartner(dt) {
  const bot = players.p2;
  if (!bot.active) return;

  if (botState.thinkCooldown > 0) {
    botState.thinkCooldown -= dt;
    bot.moving = false;
    return;
  }

  if (!botState.task) {
    const nextTask = decideBotTask();
    if (!nextTask) {
      bot.moving = false;
      botState.thinkCooldown = 0.25;
      return;
    }
    const sc = Math.floor(bot.x / TILE);
    const sr = Math.floor(bot.y / TILE);
    const path = findBotPath(sc, sr, nextTask.target.st);
    if (path === null) {
      botState.thinkCooldown = 0.35;
      return;
    }
    botState.task = nextTask;
    botState.path = path;
  }

  // Jalan mengikuti waypoint BFS
  if (botState.path.length > 0) {
    const wp = botState.path[0];
    const dx = wp.x - bot.x;
    const dy = wp.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const botSpeed = 148;

    if (dist <= 5) {
      bot.x = wp.x;
      bot.y = wp.y;
      botState.path.shift();
    } else {
      const mx = dx / dist;
      const my = dy / dist;
      bot.dirX = mx;
      bot.dirY = my;
      bot.moving = true;
      const nx = bot.x + mx * botSpeed * dt;
      const ny = bot.y + my * botSpeed * dt;
      if (isWalkable(nx, bot.y)) bot.x = nx;
      if (isWalkable(bot.x, ny)) bot.y = ny;
    }
    return;
  }

  // Sudah sampai di sebelah stasiun tujuan -> hadap stasiun & eksekusi aksi
  bot.moving = false;
  const st = botState.task.target.st;
  const dx = st.col * TILE + 32 - bot.x;
  const dy = st.row * TILE + 32 - bot.y;
  const len = Math.hypot(dx, dy) || 1;
  bot.dirX = dx / len;
  bot.dirY = dy / len;

  if (botState.task.action === "cut") {
    const stillCutting = processCutTick(botState.task.target.key, dt * 0.9);
    if (!stillCutting) {
      botState.task = null;
      botState.thinkCooldown = 0.2;
    }
  } else {
    processInteract("p2", botState.task.target.key);
    botState.task = null;
    botState.thinkCooldown = 0.22;
  }
}

// ===== RENDER CANVAS =====
function drawItemVisual(item, x, y, size = 38) {
  if (!item) return;
  if (item.kind === "item") {
    const img = sprites[ITEM_SPRITES[item.type]];
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    return;
  }

  if (item.kind === "burger") {
    const key = getBurgerSpriteKey(item.contents || ["bun"]);
    const burgerImg = sprites[key] || sprites.bun;
    if (burgerImg) {
      const drawSize = size * 1.08;
      ctx.drawImage(burgerImg, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
    }
  }
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderKitchenFrame() {
  // Bingkai kayu tegas khusus di sekeliling area dapur (0..640) agar sisi kanan tetap transparan di atas rumput
  ctx.save();
  ctx.strokeStyle = "#7d4720";
  ctx.lineWidth = 6;
  drawRoundedRect(3, 3, KITCHEN_W - 6, CANVAS_H - 6, 10);
  ctx.stroke();
  ctx.restore();
}

function renderCustomers() {
  const sorted = [...customerActors].sort((a, b) => a.y - b.y);
  for (const a of sorted) {
    const distToTarget = Math.hypot(a.targetX - a.x, a.targetY - a.y);
    const isMoving = a.state === "walking_in" || a.state === "leaving_happy" || a.state === "leaving_angry" || distToTarget > 3;
    const impatient = a.state === "waiting" && !isMoving && a.timeRatio < 0.25;
    // Kaki menapak diam saat menunggu (tidak mengambang naik-turun seperti hantu); hanya langkah memantul saat berjalan
    const bobY = isMoving ? Math.abs(Math.sin(a.bobPhase)) * -3.8 : 0;
    const shakeX = impatient ? Math.sin(a.bobPhase * 2.2) * 1.2 : 0;

    // Bayangan kaki menapak di rumput
    ctx.fillStyle = "rgba(32, 54, 18, 0.28)";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 19, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sprite pelanggan (hadap kiri saat datang/menunggu, flip kanan saat pergi)
    const img = sprites[`customer_${a.custId}`] || sprites.customer_1;
    if (img) {
      ctx.save();
      ctx.translate(a.x + shakeX, a.y - 6 + bobY);
      if (a.facing === "right") ctx.scale(-1, 1);
      ctx.drawImage(img, -26, -26, 52, 52);
      ctx.restore();
    }

    // Jika sedang pulang senang, pegang burger yang baru diterima!
    if (a.state === "leaving_happy" && a.servedBurgerKey && sprites[a.servedBurgerKey]) {
      ctx.drawImage(sprites[a.servedBurgerKey], a.x + 8, a.y - 8 + bobY * 0.6, 26, 26);
    }

    // Gelembung pesanan di SAMPING KANAN pelanggan (menampilkan ikon tiap bahan secara besar & jelas!)
    if (a.state === "walking_in" || a.state === "waiting") {
      const rec = RECIPES[a.recipeId];
      const ings = rec ? rec.ingredients : ["bun", "patty_cooked"];
      const iconSz = 22;
      const gap = 3;
      const padX = 7;
      const bw = padX * 2 + ings.length * iconSz + (ings.length - 1) * gap;
      const bh = 36;
      const bx = a.x + 25 + shakeX;
      const by = Math.max(6, Math.min(CANVAS_H - bh - 6, a.y - bh / 2 - 4 + bobY * 0.35));
      const moodColor = a.timeRatio > 0.5 ? "#2cc96b" : (a.timeRatio > 0.25 ? "#ff9f1c" : "#ff4d4d");

      ctx.save();
      // Bayangan gelembung halus
      ctx.fillStyle = "rgba(60, 32, 12, 0.14)";
      drawRoundedRect(bx, by + 2, bw, bh, 10);
      ctx.fill();

      // Badan gelembung
      ctx.fillStyle = "rgba(255, 253, 248, 0.98)";
      drawRoundedRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = a.timeRatio > 0.25 ? "#d4a478" : "#ff4d4d";
      ctx.stroke();

      // Ekor gelembung menunjuk ke kiri (ke arah pelanggan)
      const tipY = by + bh / 2;
      ctx.fillStyle = "rgba(255, 253, 248, 0.98)";
      ctx.beginPath();
      ctx.moveTo(bx + 1, tipY - 5);
      ctx.lineTo(bx + 1, tipY + 5);
      ctx.lineTo(bx - 6, tipY);
      ctx.closePath();
      ctx.fill();

      // Gambar setiap ikon bahan secara terpisah agar langsung terbaca!
      ings.forEach((ing, idx) => {
        const sp = sprites[ITEM_SPRITES[ing]];
        if (sp) {
          const ix = bx + padX + idx * (iconSz + gap);
          const iy = by + 4;
          ctx.drawImage(sp, ix, iy, iconSz, iconSz);
        }
      });

      // Bar kesabaran tipis di bagian bawah gelembung
      const barW = bw - 12;
      ctx.fillStyle = "#ead9c8";
      drawRoundedRect(bx + 6, by + bh - 7, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = moodColor;
      drawRoundedRect(bx + 6, by + bh - 7, Math.max(2, barW * a.timeRatio), 4, 2);
      ctx.fill();
      ctx.restore();
    } else if (a.state === "leaving_happy") {
      ctx.font = "900 18px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff4d8d";
      ctx.fillText("♥", a.x, a.y - 34 + bobY * 0.4);
    } else if (a.state === "leaving_angry") {
      ctx.font = "900 16px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff3b3b";
      ctx.fillText("💢", a.x, a.y - 34 + bobY * 0.4);
    }
  }
}

function renderGame() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // 1. Lantai dapur
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (sprites.floor_tile) {
        ctx.drawImage(sprites.floor_tile, c * TILE, r * TILE, TILE, TILE);
      } else {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#fff3e0" : "#f7d9be";
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }
  }

  const localTarget = getTargetTile(players[myRole]);

  // 2 & 3. Y-Sorted Rendering: Stasiun & Pemain digambar berurutan dari atas ke bawah
  // sehingga kaki & bayangan pemain tidak pernah menimpa meja di depannya.
  const drawables = [];

  for (const [key, st] of Object.entries(stations)) {
    drawables.push({
      sortY: (st.row + 1) * TILE,
      draw: () => {
        const px = st.col * TILE;
        const py = st.row * TILE;

        if (st.type === "trash") {
          ctx.fillStyle = "rgba(40, 20, 10, 0.25)";
          ctx.beginPath();
          ctx.ellipse(px + 32, py + 38, 25, 21, 0, 0, Math.PI * 2);
          ctx.fill();
          if (sprites.trash_bin) {
            ctx.drawImage(sprites.trash_bin, px + 3, py + 3, 58, 58);
          }
        } else if (st.type === "stove" && sprites.station_stove) {
          ctx.drawImage(sprites.station_stove, px, py, TILE, TILE);
        } else if (st.type === "cutting" && sprites.station_cutting) {
          ctx.drawImage(sprites.station_cutting, px, py, TILE, TILE);
        } else if (st.type.startsWith("crate_") && sprites.station_crate) {
          ctx.drawImage(sprites.station_crate, px, py, TILE, TILE);
        } else if (st.type === "delivery" && sprites.station_delivery) {
          ctx.drawImage(sprites.station_delivery, px, py, TILE, TILE);
        } else if (sprites.counter_wood) {
          ctx.drawImage(sprites.counter_wood, px, py, TILE, TILE);
        }

        if (st.type === "crate_bun" && sprites.bun) ctx.drawImage(sprites.bun, px + 13, py + 13, 38, 38);
        if (st.type === "crate_patty" && sprites.patty_raw) ctx.drawImage(sprites.patty_raw, px + 13, py + 13, 38, 38);
        if (st.type === "crate_tomato" && sprites.tomato_whole) ctx.drawImage(sprites.tomato_whole, px + 13, py + 13, 38, 38);
        if (st.type === "crate_lettuce" && sprites.lettuce_whole) ctx.drawImage(sprites.lettuce_whole, px + 13, py + 13, 38, 38);

        if (localTarget && localTarget.key === key) {
          ctx.save();
          ctx.strokeStyle = "#ffe066";
          ctx.lineWidth = 4;
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
          ctx.restore();
        }

        if (st.item) {
          drawItemVisual(st.item, px + 32, py + 30, 38);
        }

        if (st.progress > 0 && st.item) {
          const isBurnWarn = st.type === "stove" && st.item.type === "patty_cooked";
          ctx.fillStyle = "rgba(30, 18, 10, 0.78)";
          ctx.fillRect(px + 8, py + 6, TILE - 16, 9);
          ctx.fillStyle = isBurnWarn ? (Math.floor(performance.now() / 150) % 2 === 0 ? "#ff4d4d" : "#ff9f1c") : "#2cc96b";
          ctx.fillRect(px + 10, py + 8, (TILE - 20) * Math.min(1, st.progress), 5);
        }
      }
    });
  }

  for (const p of [players.p1, players.p2]) {
    if (!p.active) continue;
    drawables.push({
      sortY: p.y + 22,
      draw: () => {
        const isP1 = p === players.p1;
        // Bayangan sejajar tepat di telapak kaki (di dalam hitbox lantai)
        ctx.fillStyle = "rgba(40, 20, 10, 0.24)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 15, 17, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        let facing = "down";
        if (Math.abs(p.dirX) > Math.abs(p.dirY)) {
          facing = p.dirX < 0 ? "left" : "right";
        } else {
          facing = p.dirY < 0 ? "up" : "down";
        }
        const prefix = isP1 ? "chef_blue" : "chef_red";
        const sprite = sprites[`${prefix}_${facing}`] || sprites[prefix];
        const bobY = p.moving ? Math.abs(Math.sin(performance.now() / 90)) * -3.5 : 0;

        if (p.holding && facing === "up") {
          drawItemVisual(p.holding, p.x, p.y - 30 + bobY * 0.5, 34);
        }

        if (sprite) {
          ctx.drawImage(sprite, p.x - 29, p.y - 38 + bobY, 58, 58);
        }

        if (p.holding && facing !== "up") {
          const holdX = p.x + (facing === "left" ? -22 : facing === "right" ? 22 : 0);
          const holdY = p.y + (facing === "down" ? 10 : -2) + bobY * 0.5;
          drawItemVisual(p.holding, holdX, holdY, 34);
        }

        if (gameMode === "online" || (!isP1 && botEnabled)) {
          ctx.font = "800 11px Nunito, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(34, 20, 12, 0.78)";
          ctx.fillText(p.name, p.x, p.y - 40);
        }
      }
    });
  }

  drawables.sort((a, b) => a.sortY - b.sortY);
  for (const d of drawables) d.draw();

  // 3a. Bingkai kayu khusus area dapur (area pelanggan tetap transparan di atas rumput)
  renderKitchenFrame();

  // 3b. Pelanggan berjalan & menunggu langsung di atas rumput
  renderCustomers();

  // 4. Partikel & Floating Text
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = "900 16px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "#2b1a12";
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}

// ===== HUD & UI HELPERS =====
function renderOrdersHud() {
  ordersBar.innerHTML = "";
  for (const ord of orders) {
    const rec = RECIPES[ord.recipeId];
    if (!rec) continue;
    const pct = Math.max(0, Math.min(100, (ord.timeLeft / ord.maxTime) * 100));
    const card = document.createElement("div");
    card.className = "order-card";

    const iconsHtml = rec.ingredients
      .map((ing) => `<img src="${ASSET_FILES[ITEM_SPRITES[ing]]}" alt="${ing}" />`)
      .join("");

    const barColor = pct > 50 ? "#2cc96b" : pct > 25 ? "#ff9f1c" : "#ff4d4d";
    const custSprite = ASSET_FILES[`customer_${ord.custId || 1}`] || ASSET_FILES.customer_1;
    card.innerHTML = `
      <img class="order-cust-avatar" src="${custSprite}" alt="Pelanggan" />
      <div class="order-card-body">
        <div class="order-title">${rec.name}</div>
        <div class="order-icons">${iconsHtml}</div>
        <div class="order-timer-track">
          <div class="order-timer-fill" style="width:${pct}%;background:${barColor}"></div>
        </div>
      </div>
    `;
    ordersBar.appendChild(card);
  }
}

function updateStatsHud() {
  scoreValue.textContent = String(score);
  const mins = Math.floor(timeLeft / 60);
  const secs = Math.floor(timeLeft % 60);
  timerValue.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  if (combo >= 2) {
    comboPill.classList.remove("hidden");
    comboValue.textContent = `x${combo}`;
  } else {
    comboPill.classList.add("hidden");
  }
}

let toastTimer = null;
function showToast(msg) {
  toastMsg.textContent = msg;
  toastMsg.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastMsg.classList.add("hidden"), 2200);
}

function showScreen(target) {
  lobbyScreen.classList.add("hidden");
  waitingScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  target.classList.remove("hidden");
}

function endMatch(summaryOverride = null) {
  if (!running && !summaryOverride) return;
  running = false;
  resetFloatingJoystick();

  const finalScore = summaryOverride ? summaryOverride.score : score;
  const finalServed = summaryOverride ? summaryOverride.servedCount : servedCount;
  const finalFailed = summaryOverride ? summaryOverride.failedCount : failedCount;

  if (gameMode === "online" && myRole === "p1" && !summaryOverride) {
    coop.finishMatch({ score: finalScore, servedCount: finalServed, failedCount: finalFailed });
  }

  const thresholds = LEVELS[selectedLevel].stars;
  const starCount = thresholds.filter((t) => finalScore >= t).length;
  saveLevelStar(selectedLevel, starCount);
  renderLevelGrid();

  resultModeBadge.textContent = `Level ${selectedLevel} • ${gameMode === "online" ? "Co-op 2P" : (botEnabled ? "Solo + Bot" : "Solo")}`;
  resultStars.textContent = "★".repeat(starCount) + "☆".repeat(3 - starCount);
  resultScore.textContent = String(finalScore);
  resultServed.textContent = String(finalServed);
  resultFailed.textContent = String(finalFailed);

  const canGoNext = selectedLevel < 10 && (gameMode === "solo" || myRole === "p1");
  nextLevelBtn.classList.toggle("hidden", !canGoNext);

  showScreen(resultScreen);
}

// ===== MAIN LOOP =====
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (running) {
    updateLocalPlayer(dt);
    updateRemotePlayer(dt);
    if (gameMode === "solo" && botEnabled) updateBotPartner(dt);

    if (gameMode === "solo" || myRole === "p1") {
      updateWorldSimulation(dt);
    }
    updateCustomerActors(dt);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    renderGame();

    if (now - lastHudRender > 180) {
      lastHudRender = now;
      renderOrdersHud();
      updateStatsHud();
    }
  }

  requestAnimationFrame(loop);
}

// ===== LOBBY & ONLINE EVENT HANDLERS =====
botToggleCheckbox?.addEventListener("change", () => { botEnabled = botToggleCheckbox.checked; });

playSoloBtn.addEventListener("click", () => {
  enterFullscreenMobile();
  botEnabled = Boolean(botToggleCheckbox?.checked);
  gameMode = "solo";
  myRole = "p1";
  players.p1.name = playerNameInput.value.trim() || "Chef";
  resetMatchState(selectedLevel, false);
  running = true;
  showScreen(gameScreen);
  checkOrientation();
});

function setMpStatus(msg, cls = "") {
  mpStatus.textContent = msg;
  mpStatus.className = `mp-status ${cls}`;
}

function bindRoomSubscription() {
  coop.subscribeRoom((room) => {
    const p1 = room.players?.p1;
    const p2 = room.players?.p2;

    if (p1) {
      players.p1.name = p1.name || "Chef 1";
      slotP1Name.textContent = players.p1.name;
      slotP1.classList.toggle("ready", Boolean(p1.connected));
      if (myRole === "p2") {
        players.p1.targetX = p1.x ?? players.p1.targetX;
        players.p1.targetY = p1.y ?? players.p1.targetY;
        players.p1.dirX = p1.dirX ?? 0;
        players.p1.dirY = p1.dirY ?? 1;
        players.p1.holding = p1.holding || null;
      }
    }

    if (p2 && p2.connected) {
      players.p2.name = p2.name || "Chef 2";
      players.p2.active = true;
      slotP2Name.textContent = players.p2.name;
      slotP2.classList.add("ready");
      if (myRole === "p1") {
        players.p2.targetX = p2.x ?? players.p2.targetX;
        players.p2.targetY = p2.y ?? players.p2.targetY;
        players.p2.dirX = p2.dirX ?? 0;
        players.p2.dirY = p2.dirY ?? 1;
      } else {
        players.p2.holding = p2.holding || null;
      }
    } else {
      slotP2Name.textContent = "Menunggu teman...";
      slotP2.classList.remove("ready");
    }

    const status = room.meta?.status;
    if (status === "playing" && !running && resultScreen.classList.contains("hidden")) {
      selectedLevel = room.meta?.level || 1;
      resetMatchState(selectedLevel, true);
      if (room.world) applyWorldState(room.world);
      running = true;
      showScreen(gameScreen);
      checkOrientation();
    } else if (status === "playing" && myRole === "p2" && room.world) {
      applyWorldState(room.world);
    } else if (status === "finished" && room.meta?.summary && running) {
      endMatch(room.meta.summary);
    } else if (status === "closed" && myRole === "p2") {
      running = false;
      coop.leaveRoom();
      showScreen(lobbyScreen);
      setMpStatus("Room ditutup oleh Host.", "error");
    }
  });

  if (myRole === "p1") {
    coop.subscribeClientActions((act) => {
      if (!running) return;
      const key = `${act.tileX}_${act.tileY}`;
      if (act.type === "interact") {
        const changed = processInteract("p2", key);
        if (changed) {
          coop.syncRemoteHolding(players.p2.holding);
          coop.syncWorldState(exportWorldState());
        }
      } else if (act.type === "cut") {
        if (processCutTick(key, 0.16)) {
          coop.syncWorldState(exportWorldState());
        }
      }
    });
  }
}

createRoomBtn.addEventListener("click", async () => {
  setMpStatus("Membuat room...");
  try {
    const name = playerNameInput.value.trim() || "Chef 1";
    const code = await coop.createRoom(name, selectedLevel);
    gameMode = "online";
    myRole = "p1";
    waitingLevelBadge.textContent = `Level ${selectedLevel}`;
    displayRoomCode.textContent = code;
    waitingSubtitle.textContent = "Bagikan kode ini ke temanmu, lalu tekan Mulai Masak!";
    startOnlineBtn.classList.remove("hidden");
    bindRoomSubscription();
    showScreen(waitingScreen);
    setMpStatus("");
  } catch (err) {
    setMpStatus(err.message, "error");
  }
});

joinRoomBtn.addEventListener("click", async () => {
  setMpStatus("Menghubungkan ke room...");
  try {
    const name = playerNameInput.value.trim() || "Chef 2";
    const res = await coop.joinRoom(roomCodeInput.value, name);
    gameMode = "online";
    myRole = "p2";
    selectedLevel = res.level;
    waitingLevelBadge.textContent = `Level ${selectedLevel}`;
    displayRoomCode.textContent = res.code;
    waitingSubtitle.textContent = "Berhasil bergabung! Menunggu Host memulai permainan...";
    startOnlineBtn.classList.add("hidden");
    bindRoomSubscription();
    showScreen(waitingScreen);
    setMpStatus("");
  } catch (err) {
    setMpStatus(err.message, "error");
  }
});

copyCodeBtn.addEventListener("click", () => {
  const code = displayRoomCode.textContent;
  navigator.clipboard?.writeText(code).catch(() => {});
  showToast(`Kode ${code} disalin!`);
});

startOnlineBtn.addEventListener("click", async () => {
  if (myRole !== "p1") return;
  enterFullscreenMobile();
  resetMatchState(selectedLevel, true);
  await coop.startMatch(exportWorldState());
  running = true;
  showScreen(gameScreen);
  checkOrientation();
});

async function backToLobby() {
  running = false;
  resetFloatingJoystick();
  if (gameMode === "online") {
    await coop.leaveRoom();
  }
  renderLevelGrid();
  showScreen(lobbyScreen);
}

leaveRoomBtn.addEventListener("click", backToLobby);
exitGameBtn.addEventListener("click", backToLobby);
backLobbyBtn.addEventListener("click", backToLobby);

async function startSelectedMatch() {
  enterFullscreenMobile();
  if (gameMode === "online") {
    if (myRole === "p1") {
      resetMatchState(selectedLevel, true);
      await coop.startMatch(exportWorldState());
      running = true;
      showScreen(gameScreen);
    } else {
      showToast("Menunggu Host memulai ulang...");
    }
  } else {
    resetMatchState(selectedLevel, false);
    running = true;
    showScreen(gameScreen);
  }
}

replayBtn.addEventListener("click", startSelectedMatch);
nextLevelBtn.addEventListener("click", () => {
  if (selectedLevel < 10) selectedLevel += 1;
  startSelectedMatch();
});

fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

// ===== CEK ORIENTASI & AUTO FULLSCREEN HP =====
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
}

async function enterFullscreenMobile() {
  if (!isMobileDevice()) return;
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: "hide" });
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    }
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock("landscape");
    }
  } catch (_) {}
}

["click", "touchstart"].forEach((evt) => {
  window.addEventListener(evt, () => {
    if (running && !document.fullscreenElement && !document.webkitFullscreenElement) {
      enterFullscreenMobile();
    }
  }, { passive: true });
});

function checkOrientation() {
  if (rotateDismissed) return;
  const isMobilePortrait = window.innerWidth < 680 && window.innerHeight > window.innerWidth;
  rotateHint.classList.toggle("hidden", !isMobilePortrait);
}
window.addEventListener("resize", checkOrientation);
dismissRotateBtn.addEventListener("click", () => {
  rotateDismissed = true;
  rotateHint.classList.add("hidden");
});

// ===== SERVICE WORKER (PWA / PWABUILDER) =====
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// ===== BOOTSTRAP =====
renderLevelGrid();
if (!isFirebaseConfigured()) {
  setMpStatus("Info: Mode Solo langsung siap main. Untuk 2P Online, isi firebaseConfig di firebase.js.");
}

loadAllAssets().then(() => {
  requestAnimationFrame(loop);
});