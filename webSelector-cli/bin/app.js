#!/usr/bin/env node
import { Command } from 'commander';
import axios from 'axios';
import { load } from 'cheerio';
// Buat instance program CLI
const program = new Command();

// Set nama, versi, dan deskripsi (versi diambil dari package.json otomatis)
program
  .name('webSelector')                  // nama command di terminal
  .description('Ambil teks dari elemen web berdasarkan URL dan CSS selector')
  .version('1.0.0');                 // bisa diganti otomatis dengan package.json version

// Definisikan argument positional (wajib diisi sesuai urutan)
program
  .argument('<url>', 'URL halaman web yang ingin diambil')     // argumen pertama: wajib
  .argument('<selector>', 'CSS selector untuk elemen yang diinginkan') // argumen kedua: wajib
  
  // Tambahkan option (opsional)
  .option('-a, --all', 'Ambil teks dari SEMUA elemen yang cocok (bukan hanya yang pertama)')
  
  // Action: fungsi yang dijalankan saat command dipanggil
  .action(async (url, selector, options) => {
    try {
      // 1. Fetch HTML dari URL
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; WebTextCLI/1.0)'
        },
        timeout: 10000 // 10 detik timeout
      });

      // 2. Load HTML ke Cheerio
      const $ = load(response.data);

      // 3. Cari elemen dengan selector
      const elements = $(selector);

      // 4. Jika tidak ada elemen yang cocok
      if (elements.length === 0) {
        console.log('Tidak ditemukan elemen dengan selector tersebut.');
        process.exit(1);
      }

      // 5. Ambil teks sesuai option --all atau tidak
      if (options.all) {
        // Ambil semua elemen, satu per baris
        elements.each((i, el) => {
          const text = $(el).text().trim();
          if (text) {
            console.log(text);
          }
        });
      } else {
        // Hanya ambil elemen pertama
        const text = elements.first().text().trim();
        console.log(text);
      }

    } catch (error) {
      // Error handling yang ramah
      if (error.code === 'ENOTFOUND' || error.code === 'ERR_NAME_NOT_RESOLVED') {
        console.error('Error: URL tidak ditemukan atau tidak valid.');
      } else if (error.response) {
        console.error(`Error: Halaman mengembalikan status ${error.response.status}`);
      } else if (error.request) {
        console.error('Error: Tidak bisa terhubung ke server (cek koneksi internet).');
      } else {
        console.error('Error:', error.message);
      }
      process.exit(1);
    }
  });

// Parse argument dari terminal
program.parse(process.argv);