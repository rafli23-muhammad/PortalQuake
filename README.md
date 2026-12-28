# PortalQuake — Simulasi Gempa SNI 1726 & Dinamika Portal 2D

Aplikasi web **Seismic Telemetry & 2D Structural Dynamics Lab** untuk menganalisis dan mensimulasikan perilaku **Portal 2D** (default **2 Kolom – 1 Balok**, dapat diperluas hingga **2 Bentang × 3 Lantai**) terhadap beban gempa **SNI 1726:2019** di 8 kota Indonesia.

## Fitur Utama

- **Meja Getar Virtual 60fps (*Shake Table 2D*):** Animasi goyangan portal *real-time* berdasarkan integrasi dinamik **Newmark-Beta** dengan kurva lentur kolom, *stress heatmap* dinamis (Hijau → Cyan → Kuning → Merah), indikator **Sendi Plastis**, kontrol Play/Pause, kecepatan (`0.5× / 1× / 1.5×`), dan *timeline scrubber*.
- **Spektrum Respons SNI 1726:2019:** Perhitungan otomatis $F_a, F_v, S_{DS}, S_{D1}, T_0, T_s$, Kategori Desain Seismik (KDS A–D), periode alami $T_1$ (metode Rayleigh), dan Geser Dasar $V = C_s W$ untuk 8 kota Indonesia (`Jakarta`, `Bandung`, `Yogyakarta`, `Padang`, `Palu`, `Denpasar`, `Surabaya`, `Balikpapan`) & kelas tanah (`SC / SD / SE`).
- **5 Grafik Interaktif:**
  1. Spektrum Respons Gempa ($S_a$ vs $T$) dengan titik periode alami $T_1$.
  2. Riwayat Waktu Goyangan Atap (*Time-History*) dengan kursor waktu bergerak *live*.
  3. Diagram Momen Lentur Gempa ($M$) per elemen (`1.2D + 1.0L + 1.0E`).
  4. Diagram Gaya Geser Gempa ($V$) per elemen.
  5. Kurva Kapasitas Pushover ($V$ vs $\Delta$) dengan garis gaya gempa desain.
- **Studi Banding 8 Kota Indonesia & Laporan PDF SNI 1726.**

## Menjalankan Lokal

```bash
npm install
npm run dev
```
