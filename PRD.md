# Product Requirements Document (PRD)

## MD Reader — Desktop Markdown Viewer

**Versi Dokumen:** 1.0
**Tanggal:** 23 Juli 2026
**Platform Target:** macOS & Windows (via Tauri)
**Status:** Draft

---

## 1. Ringkasan Eksekutif

MD Reader adalah aplikasi desktop ringan untuk membuka, membaca, dan menampilkan file Markdown (`.md`) dengan tampilan yang rapi dan nyaman dibaca, tanpa perlu editor kode. Dibangun dengan Tauri untuk performa tinggi dan ukuran aplikasi kecil di macOS dan Windows.

## 2. Latar Belakang & Masalah

Developer, technical writer, dan pengguna yang sering berurusan dengan file `.md` (README, dokumentasi, catatan) sering kali harus membuka editor kode berat atau browser hanya untuk membaca file markdown dengan format yang benar. Dibutuhkan aplikasi ringan, cepat dibuka, dan fokus hanya pada _reading experience_ yang baik.

## 3. Tujuan Produk

- Menyediakan cara tercepat untuk membuka & membaca file `.md` dengan tampilan rapi
- Aplikasi ringan (<20MB), startup cepat (<1 detik)
- Mendukung fitur dasar yang dibutuhkan pembaca teknis: TOC, dark mode, syntax highlighting
- Berjalan native di macOS dan Windows dengan pengalaman konsisten

## 4. Target Pengguna

| Persona            | Kebutuhan                                             |
| ------------------ | ----------------------------------------------------- |
| Developer          | Baca README/dokumentasi project dengan cepat          |
| Technical Writer   | Preview hasil tulisan markdown sebelum publish        |
| Knowledge Worker   | Baca catatan pribadi (Obsidian-style notes)           |
| Mahasiswa/Peneliti | Baca dokumen teknis/paper yang ditulis dalam markdown |

## 5. Lingkup Produk (Scope)

### 5.1 Fitur MVP (v1.0)

| #   | Fitur                  | Prioritas   | Deskripsi                                                  |
| --- | ---------------------- | ----------- | ---------------------------------------------------------- |
| 1   | Buka file `.md`        | Must Have   | Via file picker native & drag-and-drop                     |
| 2   | Render markdown → HTML | Must Have   | Support CommonMark + GFM (tabel, checklist, strikethrough) |
| 3   | Syntax highlighting    | Must Have   | Untuk code block, mendukung bahasa umum                    |
| 4   | Dark/Light mode        | Must Have   | Toggle manual + ikut system preference                     |
| 5   | Live reload            | Must Have   | Auto refresh saat file berubah di disk                     |
| 6   | Table of Contents      | Should Have | Generate otomatis dari heading, bisa klik untuk navigasi   |
| 7   | Zoom in/out teks       | Should Have | Untuk kenyamanan baca                                      |
| 8   | Recent files           | Should Have | List file yang terakhir dibuka                             |
| 9   | Native menu & shortcut | Should Have | Cmd/Ctrl+O, Cmd/Ctrl+W, dsb                                |

### 5.2 Fitur v2.0 (Future)

| #   | Fitur                   | Deskripsi                               |
| --- | ----------------------- | --------------------------------------- |
| 1   | Split view              | Raw markdown vs preview berdampingan    |
| 2   | Search in-document      | Cari teks dalam file yang terbuka       |
| 3   | Multi-tab               | Buka beberapa file sekaligus            |
| 4   | Export to PDF/HTML      | Simpan hasil render ke format lain      |
| 5   | Custom theme/CSS        | User bisa custom tampilan preview       |
| 6   | Mermaid diagram support | Render diagram dalam code block mermaid |
| 7   | Math rendering (KaTeX)  | Support notasi matematika               |

### 5.3 Di Luar Lingkup (Out of Scope)

- Fitur edit/menulis markdown (aplikasi ini murni _reader_, bukan editor)
- Sinkronisasi cloud/cross-device
- Kolaborasi real-time
- Mobile app (fokus desktop dulu)

## 6. Requirement Fungsional Detail

### 6.1 Membuka File

- User bisa membuka file via: menu File > Open, shortcut keyboard, drag-and-drop ke window, atau "buka dengan" dari file explorer OS
- Mendukung ekstensi: `.md`, `.markdown`

### 6.2 Rendering

- Parsing menggunakan standar CommonMark + GitHub Flavored Markdown
- Mendukung: heading, list (ordered/unordered), tabel, blockquote, code block, inline code, bold/italic/strikethrough, link, gambar (local & remote), checklist/task list, horizontal rule
- Gambar relatif (relative path) harus ter-load dengan benar berdasarkan lokasi file `.md`

### 6.3 Live Reload

- Aplikasi mendeteksi perubahan file di disk (menggunakan file watcher)
- Preview otomatis update tanpa perlu reload manual
- Scroll position dipertahankan saat reload terjadi

### 6.4 Tampilan & Tema

- Default: light mode, mengikuti tema sistem OS
- Toggle manual tersedia di toolbar
- Preferensi tema disimpan secara lokal (persist antar sesi)

## 7. Requirement Non-Fungsional

| Kategori                 | Target                                          |
| ------------------------ | ----------------------------------------------- |
| Ukuran aplikasi          | < 20 MB (installer)                             |
| Waktu startup            | < 1 detik                                       |
| Penggunaan RAM saat idle | < 100 MB                                        |
| Kompatibilitas OS        | macOS 12+ (Monterey), Windows 10+               |
| Bundle format            | `.dmg` untuk macOS, `.msi`/`.exe` untuk Windows |
| Aksesibilitas            | Kontras warna cukup, font scalable              |

## 8. Tech Stack

| Layer               | Teknologi                       |
| ------------------- | ------------------------------- |
| Framework desktop   | Tauri                           |
| Frontend            | React + TypeScript + Vite       |
| Styling             | Tailwind CSS                    |
| Markdown parser     | markdown-it (dengan plugin GFM) |
| Syntax highlighting | Shiki                           |
| File watcher        | notify (Rust crate)             |
| State/storage lokal | tauri-plugin-store              |
| CI/CD               | GitHub Actions + tauri-action   |

## 9. User Flow Utama

1. User membuka aplikasi → tampilan awal kosong dengan tombol "Open File" atau drop zone
2. User memilih/drag file `.md` → file dirender ke tampilan preview
3. User bisa toggle dark mode, zoom, atau klik TOC untuk navigasi
4. Jika file diedit di aplikasi lain, preview otomatis update
5. User menutup file/app → recent file tersimpan untuk sesi berikutnya

## 10. Metrik Keberhasilan (Success Metrics)

| Metrik                                  | Target                   |
| --------------------------------------- | ------------------------ |
| Waktu buka file hingga tampil           | < 500ms untuk file < 1MB |
| Crash rate                              | < 0.1% sesi              |
| Ukuran installer                        | < 20MB kedua platform    |
| Rating pengguna awal (jika dipublikasi) | ≥ 4.0/5.0                |

## 11. Risiko & Mitigasi

| Risiko                                        | Mitigasi                                                     |
| --------------------------------------------- | ------------------------------------------------------------ |
| Build macOS butuh mesin macOS                 | Gunakan GitHub Actions dengan macOS runner                   |
| Perbedaan rendering font antar OS             | Bundle custom font, jangan andalkan system font              |
| File watcher tidak konsisten di semua OS      | Test menyeluruh + gunakan crate `notify` yang cross-platform |
| Parsing markdown edge-case (nested list, dsb) | Gunakan parser yang sudah teruji (markdown-it) + test suite  |

## 12. Timeline Estimasi

| Fase                          | Estimasi Waktu             |
| ----------------------------- | -------------------------- |
| Setup project & skeleton UI   | 2–3 hari                   |
| Markdown rendering + styling  | 3–4 hari                   |
| File watcher (live reload)    | 1–2 hari                   |
| Dark mode, TOC, zoom          | 2–3 hari                   |
| Build & packaging (mac + win) | 2–3 hari                   |
| Testing lintas OS             | 1–2 hari                   |
| **Total MVP**                 | **2–3 minggu** (part-time) |

## 13. Open Questions

- Apakah aplikasi akan didistribusikan publik (App Store/Microsoft Store) atau hanya internal/personal use?
- Apakah perlu auto-update mechanism (Tauri updater)?
- Apakah perlu dukungan untuk membuka folder (bukan cuma single file) untuk kasus dokumentasi multi-file?

---

_Dokumen ini adalah working draft dan dapat disesuaikan seiring berjalannya development._
