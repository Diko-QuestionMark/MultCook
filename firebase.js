// ============================================================================
// firebase.js — Modul Sinkronisasi Real-Time 2 Pemain (Firebase RTDB)
// ============================================================================
// Cara mengaktifkan mode 2P Online:
// 1. Buat project di https://console.firebase.google.com/
// 2. Aktifkan Realtime Database (pilih region Singapore / asia-southeast1).
// 3. Salin konfigurasi Web App kamu ke objek `firebaseConfig` di bawah ini.
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  push,
  remove,
  onValue,
  onChildAdded,
  onDisconnect,
  off
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// >>> GANTI DENGAN KONFIGURASI FIREBASE PROJECT KAMU <<<
const firebaseConfig = {
  apiKey: "AIzaSyBpSs8pxuDcGUd_GoMiHZSQWguIrg2VacQ",
  authDomain: "dapur-duo.firebaseapp.com",
  databaseURL: "https://dapur-duo-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "dapur-duo",
  storageBucket: "dapur-duo.firebasestorage.app",
  messagingSenderId: "69148982359",
  appId: "1:69148982359:web:957d2749823eabcf7af712",
  measurementId: "G-HNRBS3YLNZ"
};

let db = null;
let configured = false;

function initFirebaseIfReady() {
  if (db) return true;
  if (!firebaseConfig.databaseURL || firebaseConfig.databaseURL.includes("ISI_PROJECT_ID")) {
    configured = false;
    return false;
  }
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  configured = true;
  return true;
}

export function isFirebaseConfigured() {
  return initFirebaseIfReady() && configured;
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class FirebaseCoopClient {
  constructor() {
    this.roomCode = null;
    this.role = null; // "p1" (Host) | "p2" (Client)
    this.listeners = [];
    this.lastPosSent = 0;
  }

  async createRoom(playerName, level) {
    if (!initFirebaseIfReady()) {
      throw new Error("Firebase belum dikonfigurasi. Isi firebaseConfig di file firebase.js (lihat README.md).");
    }

    const code = generateRoomCode();
    const roomRef = ref(db, `rooms/${code}`);

    const initialData = {
      meta: {
        status: "waiting",
        level,
        createdAt: Date.now()
      },
      players: {
        p1: {
          name: playerName || "Chef 1",
          connected: true,
          x: 160,
          y: 224,
          dirX: 0,
          dirY: 1,
          holding: null
        }
      }
    };

    await set(roomRef, initialData);
    onDisconnect(ref(db, `rooms/${code}/meta/status`)).set("closed");
    onDisconnect(ref(db, `rooms/${code}/players/p1/connected`)).set(false);

    this.roomCode = code;
    this.role = "p1";
    return code;
  }

  async joinRoom(rawCode, playerName) {
    if (!initFirebaseIfReady()) {
      throw new Error("Firebase belum dikonfigurasi. Isi firebaseConfig di file firebase.js (lihat README.md).");
    }

    const code = rawCode.trim().toUpperCase();
    if (code.length !== 4) {
      throw new Error("Kode room harus 4 karakter.");
    }

    const roomRef = ref(db, `rooms/${code}`);
    const snap = await get(roomRef);
    if (!snap.exists()) {
      throw new Error(`Room "${code}" tidak ditemukan.`);
    }

    const room = snap.val();
    if (room.meta?.status === "closed") {
      throw new Error("Room ini sudah ditutup oleh Host.");
    }
    if (room.players?.p2?.connected) {
      throw new Error("Room sudah penuh (maksimal 2 pemain).");
    }

    const p2Ref = ref(db, `rooms/${code}/players/p2`);
    await set(p2Ref, {
      name: playerName || "Chef 2",
      connected: true,
      x: 480,
      y: 224,
      dirX: 0,
      dirY: 1,
      holding: null
    });

    onDisconnect(ref(db, `rooms/${code}/players/p2/connected`)).set(false);

    this.roomCode = code;
    this.role = "p2";
    return { code, level: room.meta?.level || 1 };
  }

  subscribeRoom(onRoomUpdate) {
    if (!db || !this.roomCode) return;
    const roomRef = ref(db, `rooms/${this.roomCode}`);
    const cb = (snap) => {
      if (snap.exists()) onRoomUpdate(snap.val());
    };
    onValue(roomRef, cb);
    this.listeners.push({ ref: roomRef, cb });
  }

  // Host mendengarkan aksi dari Client (p2) agar state meja/item tetap sinkron tanpa bentrok
  subscribeClientActions(onAction) {
    if (!db || !this.roomCode || this.role !== "p1") return;
    const actionsRef = ref(db, `rooms/${this.roomCode}/actions`);
    const cb = (snap) => {
      const action = snap.val();
      if (action) {
        onAction(action);
        remove(snap.ref);
      }
    };
    onChildAdded(actionsRef, cb);
    this.listeners.push({ ref: actionsRef, cb });
  }

  async startMatch(initialWorldState) {
    if (!db || !this.roomCode || this.role !== "p1") return;
    await update(ref(db, `rooms/${this.roomCode}`), {
      "meta/status": "playing",
      world: initialWorldState
    });
  }

  async finishMatch(summary) {
    if (!db || !this.roomCode || this.role !== "p1") return;
    await update(ref(db, `rooms/${this.roomCode}/meta`), {
      status: "finished",
      summary
    });
  }

  // Kirim posisi pemain maksimal ~15 kali per detik (hemat kuota & lancar di HP)
  syncMyPosition(playerState, force = false) {
    if (!db || !this.roomCode || !this.role) return;
    const now = performance.now();
    if (!force && now - this.lastPosSent < 65) return;
    this.lastPosSent = now;

    const payload = {
      x: Math.round(playerState.x),
      y: Math.round(playerState.y),
      dirX: Number(playerState.dirX.toFixed(2)),
      dirY: Number(playerState.dirY.toFixed(2))
    };
    if (this.role === "p1") {
      payload.holding = playerState.holding || null;
    }

    update(ref(db, `rooms/${this.roomCode}/players/${this.role}`), payload);
  }

  // Host mengirim state dapur (meja, pesanan, skor, timer) ke RTDB
  syncWorldState(worldState) {
    if (!db || !this.roomCode || this.role !== "p1") return;
    set(ref(db, `rooms/${this.roomCode}/world`), worldState);
  }

  // Host memperbarui item yang dipegang P2 setelah memproses aksi P2
  syncRemoteHolding(holding) {
    if (!db || !this.roomCode || this.role !== "p1") return;
    update(ref(db, `rooms/${this.roomCode}/players/p2`), {
      holding: holding || null
    });
  }

  // Client mengirim permintaan interaksi (ambil/taruh/potong) ke Host
  sendClientAction(type, tileX, tileY) {
    if (!db || !this.roomCode || this.role !== "p2") return;
    push(ref(db, `rooms/${this.roomCode}/actions`), {
      type,
      tileX,
      tileY,
      ts: Date.now()
    });
  }

  async leaveRoom() {
    for (const l of this.listeners) {
      off(l.ref, "value", l.cb);
      off(l.ref, "child_added", l.cb);
    }
    this.listeners = [];

    if (db && this.roomCode && this.role) {
      try {
        if (this.role === "p1") {
          await update(ref(db, `rooms/${this.roomCode}/meta`), { status: "closed" });
        } else {
          await update(ref(db, `rooms/${this.roomCode}/players/p2`), { connected: false });
        }
      } catch (_) {
        // abaikan jika koneksi sudah terputus
      }
    }
    this.roomCode = null;
    this.role = null;
  }
}
