<p align="center">
  <img src="assets/banner.jpg" alt="Gemini on Duty: jembatan dengan izin manusia antara Gemini Web dan komputer Windows Anda" width="100%">
</p>

<p align="center">
  <a href="README.md">English</a> &nbsp;|&nbsp; <strong>Bahasa Indonesia</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/versi-0.3.0-1E40AF?style=for-the-badge" alt="Versi 0.3.0">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10 dan 11">
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 18 ke atas">
  <img src="https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Brave-didukung-FB542B?style=flat-square&logo=brave&logoColor=white" alt="Brave">
  <img src="https://img.shields.io/badge/Edge-didukung-0078D7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Microsoft Edge">
  <img src="https://img.shields.io/badge/Gemini-Web-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini Web">
  <img src="https://img.shields.io/badge/MCP-didukung-0F766E?style=flat-square" alt="Mendukung MCP">
  <img src="https://img.shields.io/badge/setiap%20tindakan-butuh%20izin%20Anda-15803D?style=flat-square" alt="Setiap tindakan butuh izin Anda">
  <img src="https://img.shields.io/badge/berjalan-100%25%20lokal-1A1C1E?style=flat-square" alt="Berjalan lokal">
  <img src="https://img.shields.io/badge/bahasa-English%20%7C%20Indonesia-D97706?style=flat-square" alt="English dan Indonesia">
</p>

---

## Apa itu Gemini on Duty?

Gemini on Duty membuat obrolan di **gemini.google.com** bisa bekerja langsung dengan komputer Windows Anda. Anda cukup meminta sesuatu kepada Gemini ("lihat isi Desktop saya", "buat file todo.txt"), lalu kartu persetujuan muncul di panel samping browser. Anda baca dulu rinciannya, lalu tekan **Allow** atau **Reject**. Tidak ada satu pun tindakan yang menyentuh komputer Anda sebelum Anda menyetujuinya.

Alat ini terdiri dari dua bagian:

| Bagian | Tugasnya | Lokasi folder |
|---|---|---|
| **Ekstensi browser** | Membaca permintaan Gemini, menampilkan kartu persetujuan, dan mengirim hasilnya kembali ke obrolan | `browser-extension/` |
| **Program pendamping Windows** | Program lokal kecil yang menjalankan tindakan yang sudah Anda setujui di komputer Anda | `pc-bridge/` dan `Start-Gemini-on-Duty.bat` |

```mermaid
flowchart LR
    A["Anda meminta sesuatu ke Gemini"] --> B["Gemini menulis permintaan aksi"]
    B --> C["Ekstensi menampilkan kartu izin"]
    C -->|Izinkan| D["Program Windows menjalankannya"]
    C -->|Tolak| E["Gemini diberi tahu bahwa permintaan ditolak"]
    D --> F["Hasil kembali masuk ke obrolan"]
```

## Kenapa harus pakai ini?

Gemini di browser tidak bisa melihat file di komputer Anda. Tanpa alat ini, Anda harus menyalin isi file dari folder, menempelkannya ke obrolan, lalu menyalin balik jawaban Gemini secara manual. Gemini on Duty menghilangkan bolak-balik itu sambil tetap menjaga kendali penuh di tangan Anda.

| Manfaat | Artinya bagi Anda |
|---|---|
| **Tidak perlu salin-tempel lagi** | Gemini membaca isi file atau folder sendiri. Hasilnya langsung masuk kembali ke obrolan secara otomatis. |
| **Anda tetap pegang kendali** | Setiap permintaan menunggu tombol Izinkan atau Tolak dari Anda. Anda melihat alamat file atau perintah lengkapnya lebih dulu. |
| **Pekerjaan nyata, bukan cuma saran** | Gemini bisa langsung membuat file, membuka aplikasi, menjalankan perintah, atau memanggil alat MCP, bukan sekadar memberi petunjuk. |
| **Memakai Gemini Web yang sudah Anda pakai** | Tidak butuh akun baru, tidak butuh kunci API berbayar, dan tidak perlu pindah aplikasi chat. Tetap berjalan di gemini.google.com. |
| **File Anda tetap di komputer Anda** | Program pendamping hanya berjalan lokal di PC Anda. Gemini hanya melihat isi file ketika Anda menyetujuinya. |
| **Atur sekali, siap terus** | Aturan disisipkan otomatis di pesan pertama obrolan baru, jadi tidak perlu menempel ulang setiap kali mulai chat. |
| **Mudah diperiksa** | Kodenya ringkas dan terbuka. Setiap tindakan yang dijalankan, ditolak, atau gagal tercatat di riwayat panel. |

### Cocok dipakai jika Anda ingin

- Meminta Gemini merapikan atau meringkas isi dokumen tanpa repot mengunggah file satu per satu.
- Mengubah hasil obrolan langsung menjadi file nyata di Desktop.
- Mengecek spesifikasi PC, membuka aplikasi, atau menjalankan perintah ringan cukup dengan bahasa sehari-hari.
- Memakai asisten PC di mana setiap langkahnya terlihat jelas dan butuh persetujuan Anda.

### Kurang cocok jika Anda

- Ingin Gemini menjalankan pekerjaan panjang tanpa diawasi. Fitur Always Allow tersedia, tetapi ditujukan untuk sesi singkat yang sedang Anda pantau.
- Memakai browser selain Brave atau Edge, atau sistem operasi selain Windows. Saat ini baru itu yang didukung.

---

## Gemini on Duty atau Google Antigravity?

[Google Antigravity](https://antigravity.google) adalah aplikasi agen penuh dan alat terminal resmi dari Google yang jauh lebih besar dari proyek ini. Keduanya bukan pesaing untuk pekerjaan yang sama, jadi berikut perbandingan jujurnya:

| | **Gemini on Duty** | **Google Antigravity** |
|---|---|---|
| **Bentuknya** | Ekstensi browser ringan ditambah program lokal kecil | Aplikasi desktop dan CLI lengkap yang dibangun untuk agen AI |
| **Tempat Anda bekerja** | Di dalam obrolan biasa di gemini.google.com | Di dalam aplikasi atau terminal Antigravity |
| **Yang perlu dipasang** | Satu ekstensi browser dan Node.js | Aplikasi atau CLI Antigravity |
| **Kemampuan di PC Anda** | Lima aksi bawaan (lihat folder, baca/tulis file, buka aplikasi, jalankan perintah) ditambah server MCP lokal | Jauh lebih luas: mengedit seluruh proyek kode, menjalankan build dan pengujian, memakai browser, dan menjalankan banyak agen sekaligus |
| **Paling cocok untuk** | Pekerjaan harian, urusan file cepat, dan memanggil alat MCP lokal dari Gemini Web | Proyek pengembangan software dan pekerjaan bertahap skala besar |
| **Sistem izin** | Kartu persetujuan di setiap aksi, ditambah sakelar Always Allow opsional | Beragam mode izin dari tinjau semua sampai jalan bebas, dengan aturan allow, ask, dan deny |
| **Pengaman** | Folder inti sistem dikunci dan perintah berbahaya diblokir | Sandbox terminal dan pengaturan izin yang bisa dikustomisasi |
| **Kerumitan pasang** | Rendah. Muat ekstensi dan jalankan file `.bat` | Lebih tinggi karena merupakan platform lengkap |
| **Kustomisasi** | Tambah server MCP lokal di `mcp-servers.json`, atau ubah kode ringkasnya | Skills, rules, plugins, hooks, dan server MCP |
| **Platform** | Windows dengan browser Brave atau Edge | Cek situs resmi Antigravity untuk daftar dukungan terbaru |

### Cara memilih

- Pilih **Gemini on Duty** jika Anda nyaman mengobrol di Gemini Web, butuh bantuan untuk file atau alat di PC Anda, dan suka alat ringan yang mudah dipahami.
- Pilih **Antigravity** jika Anda sedang membangun software, butuh agen yang mengedit banyak file sekaligus dan menguji kode, atau butuh aturan izin yang lebih rinci.
- Pakai **keduanya** juga tidak masalah karena tidak saling bentrok.

Gemini on Duty adalah proyek komunitas independen, bukan buatan dan tidak berafiliasi dengan Google. Kolom Antigravity adalah ringkasan umum; kunjungi [situs Antigravity](https://antigravity.google) untuk info terbaru.

---

## Aplikasi apa saja yang bisa digerakkan?

Gemini on Duty tidak bisa mengklik tombol atau menggeser menu di dalam jendela aplikasi. Yang bisa dilakukannya adalah menulis skrip atau perintah lalu menjalankannya, sehingga aplikasi Windows apa pun yang bisa menerima skrip atau dijalankan lewat baris perintah cocok dipakai.

<p align="center">
  <img src="assets/apps-you-can-drive.png" alt="Contoh aplikasi yang cocok dengan Gemini on Duty: 3D dan CAD, cetak 3D, video dan audio, gambar, dokumen, file dan kode" width="100%">
</p>

**Contoh alur pada Blender**

1. Anda meminta: "Buatkan kubus berwarna merah lalu simpan sebagai cube.blend."
2. Gemini menulis skrip Python kecil ke sebuah file (muncul kartu **Create or edit file**, Anda izinkan).
3. Gemini menjalankan Blender di balik layar sambil menyuruhnya membaca skrip itu (muncul kartu **Run a Windows command**, Anda izinkan).
4. Hasil keluaran perintahnya dikirim kembali ke obrolan.

Pola yang sama berlaku untuk FFmpeg (video), ImageMagick (gambar), Pandoc dan LibreOffice (dokumen), PowerShell (file), dan alat sejenisnya.

| Berjalan dengan baik | Terbatas | Belum didukung |
|---|---|---|
| Aplikasi yang punya mode perintah atau skrip | Aplikasi yang hanya bisa dibuka atau diarahkan ke satu file, seperti Photoshop | Mengklik menu, menggeser slider, atau membaca tampilan layar |
| Pekerjaan massal: ubah format, ubah ukuran, ganti nama, arsip | | Game dan pekerjaan visual interaktif langsung |

**Catatan penting**

- Setiap perintah Windows berhenti setelah **30 detik** (panggilan alat MCP menunggu hingga **60 detik**). Untuk proses render yang lama, minta Gemini menjalankannya di latar belakang lalu cek hasilnya nanti.
- Aplikasi yang dipanggil harus sudah terpasang di komputer Anda.
- Server MCP lokal (stdio) sudah didukung langsung melalui file `pc-bridge/mcp-servers.json`.
- Daftar aplikasi pada gambar adalah contoh yang cocok secara cara kerja. Pengujian bawaan memakai server MCP tiruan sudah lolos, sedangkan aplikasi eksternal seperti Blender dan FFmpeg belum diuji penuh satu per satu bersama Gemini on Duty.

---

## Apa saja yang bisa diminta Gemini?

| Tindakan | Contoh permintaan | Label risiko |
|---|---|---|
| Lihat isi folder | "Apa saja isi folder Desktop saya?" | Aman |
| Baca file teks | "Baca file catatan.txt di Documents" | Aman |
| Buat atau ubah file teks | "Simpan daftar belanja ke Desktop" | Hati-hati |
| Buka aplikasi atau file | "Buka Notepad" | Hati-hati |
| Jalankan alat MCP | "Pakai server MCP yang aktif untuk membuat objek 3D" | Hati-hati |
| Jalankan perintah Windows | "Cek spesifikasi PC saya" | Berisiko Tinggi |

---

## Memakai Server MCP Lokal (Opsional)

Anda bisa menyambungkan server MCP lokal apa pun (seperti Filesystem, Blender MCP, atau alat MCP buatan sendiri) langsung ke Gemini on Duty tanpa memasang paket tambahan.

### 1. Buat file `pc-bridge/mcp-servers.json`

Salin file [`pc-bridge/mcp-servers.example.json`](pc-bridge/mcp-servers.example.json) lalu ubah nama salinannya menjadi `pc-bridge/mcp-servers.json`.

### 2. Masukkan daftar server MCP Anda

Tempelkan daftar server di bawah bagian `"mcpServers"`. Susunannya sama persis dengan format standar di Claude Desktop, Cursor, atau Antigravity:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "C:\\Users\\NamaAnda\\Desktop"
      ],
      "enabled": true
    },
    "blender": {
      "command": "uvx",
      "args": ["blender-mcp"],
      "enabled": false
    }
  }
}
```

- Isi `"enabled": true` (atau hapus baris `"enabled"`) untuk server yang ingin dinyalakan.
- Isi `"enabled": false` jika ingin menyimpan server di daftar tanpa menyalakannya dulu.
- Bagian tambahan opsional: `"env"` (jika butuh kunci/variabel lingkungan) dan `"cwd"` (folder kerja).

### 3. Muat dan pilih server di panel samping

1. Pastikan **`Start-Gemini-on-Duty.bat`** sedang berjalan.
2. Di panel samping **Gemini on Duty** bagian **Alat MCP** (**MCP Tools**), klik tombol **Muat Ulang MCP** (**Reload MCP**).
3. Centang **Pakai di obrolan Gemini** (**Use in Gemini chat**) pada server yang ingin dibawa ke obrolan berikutnya. Hanya server yang dicentang yang dimasukkan ke aturan supaya teks obrolan tetap ringkas.

<p align="center">
  <img src="assets/step-mcp.png" alt="Bagian Alat MCP di panel samping yang menampilkan server Aktif dan Nonaktif beserta kotak centang Pakai di obrolan Gemini" width="380">
</p>

### 4. Minta Gemini di obrolan baru

Buka obrolan baru di [gemini.google.com](https://gemini.google.com) lalu minta Gemini memakai alat tersebut (misalnya: *"Cek adegan di Blender saya"*). Saat Gemini memanggil alat MCP, kartu persetujuan akan menampilkan nama server, nama alat, dan parameternya agar Anda bisa menekan **Allow and Run**, **Always Allow**, atau **Reject**.

> [!NOTE]
> File `pc-bridge/mcp-servers.json` sudah dikecualikan di `.gitignore`, sehingga alamat folder atau kunci pribadi Anda tidak akan pernah ikut terunggah ke GitHub. Jika ada server yang berstatus **Gagal** (**Failed**), baca pesan error di bawah namanya untuk memastikan program perintahnya (`npx`, `uvx`, `node`, atau `python`) sudah terpasang di Windows.

---

## Mulai dalam 4 langkah

Langkah 1 sampai 3 cukup dikerjakan satu kali saja.

### Langkah 1. Pasang Node.js

Unduh versi **LTS** dari [nodejs.org](https://nodejs.org) lalu pasang seperti program biasa. Lewati langkah ini jika Node.js versi 18 atau lebih baru sudah terpasang.

### Langkah 2. Pasang ekstensi di browser

1. Unduh atau clone repositori ini.
2. Buka `brave://extensions` (di Brave) atau `edge://extensions` (di Edge).
3. Nyalakan **Developer mode** di pojok kanan atas.
4. Klik **Load unpacked** lalu pilih folder `browser-extension`.
5. Klik ikon puzzle di bilah atas browser lalu sematkan **Gemini on Duty**.

### Langkah 3. Sambungkan ekstensi ke Windows

1. Klik dua kali **`Start-Gemini-on-Duty.bat`**. Jendela hitam akan terbuka dan halaman Gemini otomatis terbuka di browser. Biarkan jendela hitam ini tetap terbuka.
2. Kode pasangan sudah otomatis disalin ke papan klip Anda.
3. Klik ikon **Gemini on Duty** untuk membuka panel samping, lalu klik **Connection** (atau **Sambungan**).
4. Tekan `Ctrl+V` di kotak **Pairing Code** lalu klik **Save and Check Connection**.

<p align="center">
  <img src="assets/step-connect.png" alt="Pengaturan sambungan dengan kolom kode pasangan" width="380">
</p>

Jika lencana di atas sudah bertuliskan **Connected to Windows**, sambungan siap dipakai.

### Langkah 4. Mulai mengobrol

Buka obrolan baru di [gemini.google.com](https://gemini.google.com) dan ketik permintaan Anda seperti biasa. Aturan yang dibutuhkan Gemini otomatis disisipkan oleh ekstensi pada pesan pertama Anda, jadi tidak ada yang perlu ditempel manual.

<p align="center">
  <img src="assets/step-chat-setup.png" alt="Kartu Persiapan Obrolan dengan sakelar sisip otomatis, tombol pasang skill, dan unduh SKILL.md" width="380">
</p>

Biarkan kotak **Auto-enable rules in new chats** tetap tercentang. Lepas centangnya kalau Anda hanya ingin mengobrol biasa tanpa akses ke komputer.

---

## Pemakaian sehari-hari

1. Jalankan **`Start-Gemini-on-Duty.bat`** dan biarkan jendela hitamnya tetap menyala.
2. Buka panel samping **Gemini on Duty**.
3. Tanyakan atau minta sesuatu ke Gemini.
4. Kartu persetujuan akan muncul. Baca rinciannya, lalu pilih:

<p align="center">
  <img src="assets/step-approve.png" alt="Kartu persetujuan dengan tombol Allow and Run, Always Allow, dan Reject" width="380">
</p>

| Tombol | Yang terjadi |
|---|---|
| **Allow and Run** | Menjalankan satu permintaan ini saja |
| **Always Allow** | Menjalankan permintaan ini dan permintaan berikutnya secara otomatis tanpa bertanya lagi (baca peringatan di bawah) |
| **Reject** | Tidak ada yang dijalankan, dan Gemini diberi tahu bahwa Anda menolaknya |

5. Hasilnya tampil di panel dan dikirim balik ke obrolan Gemini agar ia bisa melanjutkan langkah berikutnya.

<p align="center">
  <img src="assets/step-result.png" alt="Hasil dari Windows tampil di panel dengan sakelar Always Allow menyala" width="380">
</p>

> [!WARNING]
> **Always Allow** melewati kartu persetujuan. Nyalakan hanya saat Anda aktif mengawasi obrolan, lalu matikan kembali setelah selesai. Kunci pengaman pada folder sistem Windows tetap berlaku.

### Tampilan panel secara keseluruhan

<p align="center">
  <img src="assets/panel-overview.png" alt="Tampilan menyeluruh panel samping Gemini on Duty" width="380">
</p>

Tangkapan layar di halaman ini diambil dari mode pratinjau panel memakai data contoh, bukan dari PC sungguhan.

---

## Cara lain memberi aturan ke Gemini

Sisip otomatis adalah cara paling praktis. Jika Anda lebih suka cara lain, panel samping menyediakan tombol-tombol ini:

| Pilihan | Caranya | Kapan dipakai |
|---|---|---|
| **Install Skill to Gemini** | Buka menu **Keahlian (Skills)** dan jendela **Upload keahlian** di gemini.google.com, lalu klik tombol ini | Anda ingin aturan tersimpan di akun Gemini Anda |
| **Download SKILL.md** | Dari panel samping, atau pakai file [`gemini-skill/SKILL.md`](gemini-skill/SKILL.md) | Anda ingin mengunggah filenya secara manual |
| **Copy Gem Rules** | Dari panel samping, lalu tempel ke kolom instruksi Gem | Anda lebih suka memakai Gem khusus |
| **Send Opening Prompt** dan **Send Rule Reminder** | Dari panel samping | Gemini lupa aturan format di obrolan yang sudah panjang |

Anda dapat mengganti bahasa panel antara bahasa Inggris dan Indonesia kapan saja lewat tombol bahasa di pojok atas panel.

---

## Keamanan

- **Anda menyetujui setiap tindakan.** Tidak ada yang berjalan sendiri kecuali Anda menyalakan Always Allow.
- **Folder sistem dikunci.** `C:\Windows`, `C:\Program Files`, `C:\Program Files (x86)`, dan `C:\ProgramData` tidak bisa diubah.
- **Perintah berbahaya diblokir**, seperti memformat drive atau mematikan PC.
- **Semuanya berjalan lokal di komputer Anda.** Program pendamping hanya mendengar di alamat lokal `127.0.0.1` dan mewajibkan kode pasangan.
- **Ada catatan riwayat.** Setiap tindakan yang dijalankan, ditolak, maupun gagal dicatat di daftar riwayat panel.

Rincian lengkapnya ada di [SECURITY-RULES.md](SECURITY-RULES.md).

## Jika ada kendala

| Yang terlihat | Yang perlu dilakukan |
|---|---|
| Jendela `.bat` bilang Node.js belum ada | Pasang Node.js LTS dari [nodejs.org](https://nodejs.org), lalu jalankan ulang |
| **Not connected to Windows** | Pastikan jendela hitam masih terbuka, lalu klik **Refresh** |
| **Reload gemini.google.com tab** | Muat ulang halaman Gemini satu kali |
| Hasil tidak masuk ke kotak ketik Gemini | Klik **Send Again**, atau **Copy Result** lalu tempel manual |
| Gemini lupa aturan format | Klik **Send Rule Reminder** |
| Ikon ekstensi belum berubah setelah pembaruan | Buka halaman ekstensi browser lalu klik panah muat ulang pada kartu **Gemini on Duty** |

## Panduan lainnya

- [README.md](README.md): halaman utama dalam bahasa Inggris
- [USER-GUIDE.md](USER-GUIDE.md): panduan teks dalam bahasa Inggris
- [docs/PANDUAN-PAKAI.md](docs/PANDUAN-PAKAI.md): panduan teks ringkas dalam bahasa Indonesia
- [gemini-skill/SKILL.md](gemini-skill/SKILL.md): file skill siap unggah untuk menu Keahlian Gemini
