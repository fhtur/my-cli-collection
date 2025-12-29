# Node.js CLI Tools Collection

Kumpulan 4 aplikasi Command Line (CLI) buatan sendiri menggunakan Node.js.

## Daftar Tools

1. **`webselector`**  
   Ambil teks dari halaman web berdasarkan CSS selector  
   → `webselector https://example.com "h1"`

2. **`ghstars`**  
   Tampilkan repo GitHub dengan stars terbanyak dalam rentang tanggal  
   → `ghstars --language javascript --top 20`

3. **`renamer`**  
   Bulk rename file di folder (support prefix, suffix, replace)  
   → `renamer . --prefix "foto-"`

4. **`imgcompress`**  
   Kompres semua gambar di folder menggunakan Sharp  
   → `imgcompress ./photos --output ./compressed`

## Cara Install & Pakai

Setiap tool bisa diinstall secara global dari folder masing-masing:

```bash
# Contoh untuk webselector
cd webselector
npm link

# Lakukan hal yang sama untuk tool lain
cd ../ghstars && npm link
cd ../renamer && npm link
cd ../imgcompress && npm link