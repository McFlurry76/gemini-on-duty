# Panduan Pemakaian: Gemini on Duty

Panduan singkat ini menjelaskan cara menyalakan, memasang, dan memakai alat pendamping setiap hari.

## 1. Syarat di Komputer Windows (Cukup Sekali)
Pastikan program **Node.js** (versi 18 ke atas) sudah terpasang di Windows. Jika belum punya, unduh versi LTS dari `https://nodejs.org` lalu pasang seperti biasa.

## 2. Memasang Alat Tambahan di Browser (Cukup Sekali)

### Untuk Browser Brave
1. Buka Brave lalu ketik di baris alamat: `brave://extensions`
2. Di pojok kanan atas, nyalakan tombol **Developer mode** (Mode pengembang).
3. Klik tombol **Load unpacked** (Muat ekstensi yang belum dikemas).
4. Pilih folder `browser-extension` di dalam folder proyek ini.
5. Klik ikon potongan puzzle di pojok kanan atas Brave, lalu sematkan **Gemini on Duty** agar mudah diklik.

### Untuk Browser Microsoft Edge
1. Buka Edge lalu ketik di baris alamat: `edge://extensions`
2. Di panel kiri (atau atas), nyalakan tombol **Developer mode** (Mode pengembang).
3. Klik tombol **Load unpacked** (Muat yang dibuka kemasannya).
4. Pilih folder `browser-extension` di dalam folder proyek ini.
5. Klik ikon puzzle di pojok kanan atas Edge lalu tampilkan ikonnya di bilah atas.

---

## 3. Menyambungkan ke Windows (Cukup Sekali)
1. Buka folder proyek lalu klik dua kali file `Start-Gemini-on-Duty.bat`.
2. Jika Node.js sudah terpasang, jendela hitam akan terbuka dan otomatis menyalin **Kode pasangan** ke papan klip Anda. (Biarkan jendela hitam ini tetap terbuka selama Anda memakai alat ini.)
3. Klik ikon **Gemini on Duty** di pojok kanan atas Brave atau Edge untuk membuka panel samping.
4. Klik tombol **Sambungan**, tekan `Ctrl+V` untuk menempel kode pasangan tadi, lalu klik **Simpan dan Cek Sambungan**.
5. Jika berhasil, lencana di atas panel berubah menjadi **Terhubung ke Windows**.

---

## 4. Memasang Aturan di Gem Gemini (Cukup Sekali)
Cara paling mudah dan bersih adalah membuat satu Gem khusus di `gemini.google.com` sehingga Anda tidak perlu mengirim pesan pembuka di setiap obrolan baru:
1. Di panel samping **Gemini on Duty**, klik tombol **Salin Aturan Gem**.
2. Buka `https://gemini.google.com`, buka menu **Gem**, lalu buat Gem baru (misalnya beri nama **Gemini on Duty**).
3. Tempel aturan tadi ke kolom instruksi Gem lalu simpan.

---

## 5. Cara Pakai Sehari-hari
1. Pastikan jendela `Start-Gemini-on-Duty.bat` sedang menyala.
2. Buka `https://gemini.google.com` di Brave atau Edge, lalu buka obrolan baru di dalam **Gem** yang sudah Anda buat tadi.
3. Buka panel samping **Gemini on Duty**, pastikan lencana bertuliskan **Terhubung ke Windows** dan **Tab Gemini siap**.
4. Langsung ketik permintaan Anda seperti biasa, misalnya:
   - "Lihat isi folder Desktop saya."
   - "Buatkan file catatan di Desktop bernama daftar-belanja.txt."
   - "Buka aplikasi Notepad."
5. Setiap kali Gemini ingin menyentuh komputer Anda, kartu persetujuan akan muncul di panel samping. Baca dulu rinciannya, lalu klik **Izinkan dan Jalankan** atau **Tolak**.
6. Hasil dari Windows otomatis dikirim balik ke obrolan Gemini agar ia bisa melanjutkan langkah berikutnya.

Catatan: Jika sewaktu-waktu Anda memakai obrolan biasa (bukan Gem), Anda tetap bisa menekan tombol **Kirim Pesan Pembuka** di bagian bawah kartu Persiapan Obrolan.

---

## 6. Memakai Server MCP Lokal (Opsional)
1. Salin file `pc-bridge/mcp-servers.example.json` menjadi `pc-bridge/mcp-servers.json`.
2. Masukkan daftar server MCP lokal Anda di bawah bagian `"mcpServers"`, lalu ubah `"enabled": false` menjadi `"enabled": true` (atau hapus baris tersebut).
3. Di panel samping bagian **Alat MCP**, klik tombol **Muat Ulang MCP**.
4. Centang **Pakai di obrolan Gemini** pada server MCP yang ingin dipakai. Daftar alatnya otomatis ikut dikenalkan saat Anda memulai obrolan baru di Gemini.

---

## 7. Jika Ada Kendala
- Jika muncul pesan Node.js belum terpasang saat membuka `Start-Gemini-on-Duty.bat`: pasang dulu Node.js versi LTS dari `https://nodejs.org`, lalu jalankan ulang.
- Jika status tertulis **Belum terhubung ke Windows**: periksa apakah jendela `Start-Gemini-on-Duty.bat` masih terbuka atau tertutup.
- Jika status tertulis **Muat ulang tab gemini.google.com**: tekan tombol muat ulang (refresh) pada halaman Gemini.
- Jika dalam obrolan panjang Gemini lupa aturan formatnya: klik tombol **Kirim Pengingat** di panel samping.
- Jika hasil tidak terkirim otomatis ke kotak ketik Gemini: klik **Kirim Ulang** atau **Salin Hasil**, lalu tempel ke kotak ketik Gemini secara manual.
