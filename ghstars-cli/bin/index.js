#!/usr/bin/env node

import { Command } from 'commander';
import axios from 'axios';

const program = new Command();

program
  .name('ghstars')
  .description('Tampilkan repo GitHub dengan stars terbanyak dalam rentang tanggal')
  .version('1.0.0')

  .argument('[from]', 'Tanggal mulai (YYYY-MM-DD), default 7 hari lalu')
  .argument('[to]', 'Tanggal akhir (YYYY-MM-DD), default hari ini')

  .option('-t, --top <number>', 'Jumlah repo yang ditampilkan', '10')
  .option('-l, --language <language>', 'Filter berdasarkan bahasa pemrograman')

  .action(async (from, to, options) => {
    try {
      const topCount = parseInt(options.top, 10) || 10;

      // Hitung tanggal
      const today = new Date();
      const endDate = to ? new Date(to) : today;

      let startDate;
      if (from) {
        startDate = new Date(from);
      } else {
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
      }

      if (isNaN(startDate) || isNaN(endDate)) {
        console.error('Error: Format tanggal salah. Gunakan YYYY-MM-DD');
        process.exit(1);
      }

      if (startDate > endDate) {
        console.error('Error: Tanggal mulai tidak boleh lebih baru dari tanggal akhir');
        process.exit(1);
      }

      const formatDate = (date) => date.toISOString().split('T')[0];
      const fromDate = formatDate(startDate);
      const toDate = formatDate(endDate);

      // Bangun query GitHub Search API
      let query = `created:${fromDate}..${toDate}`;
      if (options.language) {
        query += ` language:${options.language}`;
      }

      const url = 'https://api.github.com/search/repositories';
      const params = {
        q: query,
        sort: 'stars',
        order: 'desc',
        per_page: Math.min(topCount, 100)  // max 100 per page
      };

      console.log(`Mencari repo dengan stars terbanyak`);
      console.log(`Periode: ${fromDate} sampai ${toDate}`);
      if (options.language) console.log(`Bahasa: ${options.language}`);
      console.log(`Menampilkan ${topCount} teratas\n`);

      // Request ke API
      const response = await axios.get(url, {
        params,
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'ghstars-cli/1.0'  // wajib biar tidak diblokir
        },
        timeout: 15000
      });

      const repos = response.data.items || [];

      if (repos.length === 0) {
        console.log('Tidak ada repo ditemukan dalam periode tersebut.');
        return;
      }

      // Tampilkan hasil dengan format rapi
      repos.slice(0, topCount).forEach((repo, index) => {
        console.log(`${index + 1}. ${repo.full_name}`);
        console.log(`   ⭐ ${repo.stargazers_count} stars`);
        console.log(`   🌍 ${repo.html_url}`);
        console.log(`   📝 ${repo.description || 'Tanpa deskripsi'}`);
        if (repo.language) console.log(`   💻 ${repo.language}`);
        console.log(''); // baris kosong antar repo
      });

      if (response.data.total_count > topCount) {
        console.log(`Catatan: Ada ${response.data.total_count} repo total. Hanya tampilkan ${topCount} teratas.`);
      }

    } catch (error) {
      if (error.response) {
        if (error.response.status === 403) {
          console.error('Error: Rate limit GitHub API tercapai (60 request/jam tanpa auth). Tunggu 1 jam atau gunakan token.');
        } else if (error.response.status === 422) {
          console.error('Error: Query tidak valid atau terlalu banyak hasil (>1000). Coba rentang tanggal lebih kecil.');
        } else {
          console.error(`Error API: ${error.response.status} - ${error.response.data.message || ''}`);
        }
      } else if (error.request) {
        console.error('Error: Tidak bisa terhubung ke GitHub (cek internet).');
      } else {
        console.error('Error:', error.message);
      }
      process.exit(1);
    }
  });

program.parse(process.argv);