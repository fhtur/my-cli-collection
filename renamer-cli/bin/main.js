#!/usr/bin/env node

import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const program = new Command();

program
  .name('renamer')
  .description('Bulk rename files di sebuah directory')
  .version('1.0.0')

  .argument('[directory]', 'Path ke directory', '.')

  .option('--from <text>', 'Text yang ingin diganti')
  .option('--to <text>', 'Text pengganti')
  .option('--prefix <text>', 'Tambah prefix di depan nama file')
  .option('--suffix <text>', 'Tambah suffix sebelum extension')
  .option('--dry-run', 'Hanya preview, tidak rename beneran', false)

  .action(async (directory, options) => {
    const dirPath = path.resolve(directory);

    // Validasi directory
    if (!fs.existsSync(dirPath) || !fs.lstatSync(dirPath).isDirectory()) {
      console.error('Error: Directory tidak ditemukan atau bukan folder.');
      process.exit(1);
    }

    // Baca isi directory
    let files;
    try {
      files = fs.readdirSync(dirPath);
    } catch (err) {
      console.error('Error: Tidak bisa baca directory.');
      process.exit(1);
    }

    // Ambil hanya file (bukan subfolder)
    const fileEntries = files
      .map(file => {
        const fullPath = path.join(dirPath, file);
        if (fs.lstatSync(fullPath).isFile()) {
          return { originalName: file, fullPath };
        }
        return null;
      })
      .filter(Boolean);

    if (fileEntries.length === 0) {
      console.log('Tidak ada file di directory ini.');
      return;
    }

    // Hitung nama baru
    const changes = [];
    fileEntries.forEach(entry => {
      let newName = entry.originalName;

      // Replace from → to
      if (options.from && options.to !== undefined) {
        newName = newName.replaceAll(options.from, options.to);
      }

      // Prefix
      if (options.prefix) {
        const ext = path.extname(newName);
        const base = path.basename(newName, ext);
        newName = options.prefix + base + ext;
      }

      // Suffix
      if (options.suffix) {
        const ext = path.extname(newName);
        const base = path.basename(newName, ext);
        newName = base + options.suffix + ext;
      }

      if (newName !== entry.originalName) {
        const newFullPath = path.join(dirPath, newName);
        changes.push({
          oldName: entry.originalName,
          newName,
          oldPath: entry.fullPath,
          newPath: newFullPath
        });
      }
    });

    if (changes.length === 0) {
      console.log('Tidak ada file yang perlu di-rename sesuai rule yang diberikan.');
      return;
    }

    // Tampilkan preview
    console.log(`Ditemukan ${fileEntries.length} file.`);
    console.log(`${changes.length} file akan di-rename:\n`);
    changes.forEach(c => {
      console.log(`  ${c.oldName} → ${c.newName}`);
    });
    console.log('');

    // Dry-run mode
    if (options.dryRun) {
      console.log('Mode --dry-run aktif: Tidak ada perubahan yang dilakukan.');
      return;
    }

    // Konfirmasi sebelum rename beneran
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise(resolve => {
      rl.question('Lanjutkan rename? (y/N): ', ans => {
        rl.close();
        resolve(ans.toLowerCase());
      });
    });

    if (answer !== 'y' && answer !== 'yes') {
      console.log('Rename dibatalkan.');
      return;
    }

    // Lakukan rename beneran
    console.log('\nMelakukan rename...');
    let successCount = 0;
    let failCount = 0;

    for (const change of changes) {
      try {
        fs.renameSync(change.oldPath, change.newPath);
        console.log(`✓ ${change.oldName} → ${change.newName}`);
        successCount++;
      } catch (err) {
        console.error(`✗ Gagal rename ${change.oldName}: ${err.message}`);
        failCount++;
      }
    }

    console.log('\nSelesai!');
    console.log(`Berhasil: ${successCount}, Gagal: ${failCount}`);
  });

program.parse(process.argv);