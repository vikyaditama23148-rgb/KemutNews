# Pedoman Kerja AI Agent — KEMUT NEWS (Integrasi Graphify)

Proyek ini menggunakan **Graphify Knowledge Graph** lokal (`graphify-out/`, mode `code-only` AST) untuk memetakan arsitektur aplikasi Next.js App Router, komponen UI, CMS, dan skema Supabase.

## Aturan Penelusuran Kode & Pemakaian Graphify

1. **Cek Ketersediaan & Kesegaran Graph Sebelum Multi-File Search**
   - Untuk pertanyaan arsitektur atau tugas lintas modul, periksa terlebih dahulu apakah `graphify-out/graph.json` tersedia dan relevan (bandingkan commit di `graphify-out/GRAPH_REPORT.md` atau jalankan `graphify check-update .`).
   - **Pengecualian tugas sederhana:** Jangan memaksakan penggunaan Graphify apabila tugas cukup diselesaikan dengan membaca **satu file** yang lokasinya sudah diketahui pasti.

2. **Query Graph Lebih Dulu**
   - Gunakan perintah Graphify yang sesuai sebelum melakukan pencarian teks ke banyak file:
     - Pencarian struktural ringkas (`file:line`): `graphify def NAME`, `graphify callers NAME`, `graphify callees NAME`, `graphify importers FILE`, `graphify outline FILE`.
     - Penelusuran topik lintas modul: `graphify query "<pertanyaan>" --budget 2000`.
     - Penelusuran konsep atau hubungan: `graphify explain "<node>"` dan `graphify path "<A>" "<B>"`.

3. **Analisis Dampak Lintas Modul**
   - Saat mengubah komponen inti, aksi server, data layer, atau proses publikasi, gunakan `graphify affected "<node_or_file>"`, `graphify importers <file>`, atau `graphify callers <symbol>` untuk mengidentifikasi modul terdampak.

4. **Verifikasi ke Kode Sumber Asli**
   - Setelah memperoleh daftar file, simbol, dan nomor baris dari Graphify, **wajib membaca source code asli** pada bagian terkait sebelum menganalisis perilaku atau melakukan perubahan.
   - Jangan menjadikan `graph.json` atau `GRAPH_REPORT.md` sebagai pengganti kode sumber maupun dokumentasi aktual.

5. **Fallback Aman**
   - Jika `graphify-out/graph.json` tidak tersedia, gagal dibaca, atau sudah kedaluwarsa/tidak mencakup file terbaru, segera lakukan penelusuran kode normal (`Get-ChildItem`/`Select-String` dan `read_file`).

6. **Pembaruan Graph Setelah Perubahan Kode**
   - Setelah selesai melakukan perubahan yang memengaruhi struktur kode atau ekspor/impor, jalankan prosedur pembaruan resmi (AST-only tanpa panggilan LLM):
     ```powershell
     $env:GRAPHIFY_BACKEND = "none"
     graphify update .
     ```
   - Jika ingin memperbarui `GRAPH_REPORT.md` dan `graph.html` juga:
     ```powershell
     $env:GRAPHIFY_BACKEND = "none"
     graphify cluster-only . --no-label
     ```
   - **Jangan pernah mengklaim graph sudah diperbarui sebelum perintah pembaruan selesai dan keluar dengan status sukses (`exit code 0`).**

7. **Batasan Keamanan**
   - File sensitif (`.env`, `.env.local`, `.env.*`, kunci privat, token) dikecualikan melalui `.graphifyignore` dan tidak boleh dimasukkan ke dalam knowledge graph.
