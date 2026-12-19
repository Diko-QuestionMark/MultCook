# Dapur Duo — 2D Top-Down Co-op Cooking Game (Web + Firebase RTDB)

Game masak top-down 2D bergaya kartun cerah untuk **HP (Landscape)** dan **PC**. Bisa dimainkan **Solo** (100% lokal tanpa internet/database) maupun **Co-op 2 Orang Online** lewat **Room Code** dengan **Firebase Realtime Database**.

## Struktur Folder

```text
dapur-duo/
├── index.html          # Tampilan Lobby, HUD, Canvas, dan kontrol sentuh HP
├── style.css           # Styling responsif mobile-first & virtual joystick
├── game.js             # Engine 2D Canvas, logika dapur, resep, audio SFX, dan input
├── firebase.js         # Sinkronisasi 2P Online via Firebase Realtime Database
└── assets/             # Aset gambar 2D kartun (.png)
```

## Cara Menjalankan Secara Lokal

Karena game menggunakan ES Modules (`type="module"`), jalankan lewat local server sederhana (jangan langsung klik ganda `index.html` lewat `file://`):

```bash
# Menggunakan Python
python3 -m http.server 8080

# Atau menggunakan Node.js / VS Code Live Server
npx serve .
```

Lalu buka `http://localhost:8080` di browser PC atau buka lewat IP lokal dari browser HP yang satu Wi-Fi.

## Cara Mengaktifkan Mode 2P Online (Firebase RTDB)

1. Buka [Firebase Console](https://console.firebase.google.com/) dan buat project baru.
2. Masuk ke menu **Build → Realtime Database → Create Database**, lalu pilih region **Singapore (`asia-southeast1`)** supaya ping dari Indonesia rendah.
3. Untuk tahap uji coba awal, atur **Rules** Realtime Database seperti ini:
   ```json
   {
     "rules": {
       "rooms": {
         "$roomId": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```
4. Buka **Project Settings → Your apps → Add Web App (`</>`)**, lalu salin `firebaseConfig` ke dalam file `firebase.js`.
5. Deploy folder `dapur-duo` ke **Firebase Hosting**, **GitHub Pages**, **Netlify**, atau **Vercel**, lalu buka link-nya dari 2 HP berbeda!

## Kontrol

- **HP (Sentuh):**
  - **Joystick Kiri:** Gerak bebas 360°
  - **Tombol Hijau (Kanan):** Ambil / Taruh / Gabung ke Piring / Antar Pesanan / Buang
  - **Tombol Oranye:** Tahan sambil menghadap Talenan untuk memotong Tomat atau Selada
  - **Tombol Biru (Dash):** Sprint singkat
- **PC (Keyboard):**
  - `WASD` atau `Panah`: Gerak
  - `E` atau `Spasi`: Ambil / Taruh / Antar
  - `F` (tahan): Potong bahan di Talenan
  - `Shift`: Dash

## Build APK Android via PWABuilder

Project ini sudah dilengkapi `manifest.json`, `sw.js` (Service Worker offline), dan ikon `192x192` & `512x512`:
1. Deploy folder `dapur-duo` ke hosting HTTPS (GitHub Pages, Firebase Hosting, Netlify, atau Vercel).
2. Buka [pwabuilder.com](https://www.pwabuilder.com/) dan masukkan URL game kamu.
3. Pilih **Package for Stores → Android (TWA)** untuk mengunduh paket APK/AAB siap install di HP!
