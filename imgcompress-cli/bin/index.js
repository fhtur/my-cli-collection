#!/usr/bin/env node

import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const program = new Command();

program
  .name('imgcompress')
  .description('Kompres semua gambar di directory')
  .version('1.0.0')

  .argument('<directory>', 'Path ke directory yang berisi gambar')

  .option('-o, --output <path>', 'Folder output (jika tidak ada, overwrite in-place)')
  .option('-q, --quality <number>', 'Kualitas kompresi (1-100)', '80')
  .option('--dry-run', 'Hanya preview estimasi penghematan tanpa kompres', false)

  .action(async (directory, options) => {
    const inputDir = path.resolve(directory);
    const quality = parseInt(options.quality, 10);

    if (isNaN(quality) || quality < 1 || quality > 100) {
      console.error('Error: --quality harus antara 1-100');
      process.exit(1);
    }

    // Validasi input directory
    if (!fs.existsSync(inputDir) || !fs.lstatSync(inputDir).isDirectory()) {
      console.error('Error: Directory input tidak ditemukan.');
      process.exit(1);
    }

    // Buat output directory jika perlu
    let outputDir = inputDir;
    if (options.output) {
      outputDir = path.resolve(options.output);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
        console.log(`Folder output dibuat: ${outputDir}`);
      }
    }

    // Baca file
    const files = fs.readdirSync(inputDir);
    const supportedExt = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff', '.tif'];
    const imageFiles = files
      .filter(file => {
        const ext = path.extname(file).toLowerCase();
        const fullPath = path.join(inputDir, file);
        return supportedExt.includes(ext) && fs.lstatSync(fullPath).isFile();
      })
      .map(file => ({
        name: file,
        inputPath: path.join(inputDir, file),
        outputPath: path.join(outputDir, file)
      }));

    if (imageFiles.length === 0) {
      console.log('Tidak ada gambar yang didukung ditemukan.');
      return;
    }

    console.log(`Ditemukan ${imageFiles.length} gambar.\n`);

    let totalBefore = 0;
    let totalAfter = 0;

    for (const img of imageFiles) {
      const beforeSize = fs.statSync(img.inputPath).size;
      totalBefore += beforeSize;

      if (options.dryRun) {
        // Estimasi sederhana: JPEG/PNG/WebP biasanya bisa dikompres 40-70%
        const estimatedAfter = Math.floor(beforeSize * 0.5);
        totalAfter += estimatedAfter;
        console.log(`${img.name} → estimasi ${formatBytes(beforeSize)} → ${formatBytes(estimatedAfter)}`);
        continue;
      }

      try {
        const image = sharp(img.inputPath);
        const metadata = await image.metadata();
        const ext = path.extname(img.name).toLowerCase();

        let pipeline = image
          .rotate() // auto rotate berdasarkan EXIF
          .toFormat(metadata.format, { quality });

        // Optimasi khusus per format
        if (ext === '.png') {
          pipeline = pipeline.png({ compressionLevel: 9, adaptiveFiltering: true });
        } else if (ext === '.webp') {
          pipeline = pipeline.webp({ quality });
        } else if (ext === '.avif') {
          pipeline = pipeline.avif({ quality });
        }

        await pipeline.toFile(img.outputPath);

        const afterSize = fs.statSync(img.outputPath).size;
        totalAfter += afterSize;

        console.log(`✓ ${img.name} → ${formatBytes(beforeSize)} → ${formatBytes(afterSize)} (hemat ${formatBytes(beforeSize - afterSize)})`);
      } catch (err) {
        console.error(`✗ Gagal kompres ${img.name}: ${err.message}`);
      }
    }

    if (options.dryRun) {
      console.log('\nMode --dry-run: Tidak ada file yang dikompres.');
      const estimatedSaving = totalBefore - totalAfter;
      console.log(`Estimasi total: ${formatBytes(totalBefore)} → ${formatBytes(totalAfter)} (hemat ~${formatBytes(estimatedSaving)})`);
    } else {
      const saving = totalBefore - totalAfter;
      console.log('\nSelesai kompresi!');
      console.log(`Total: ${formatBytes(totalBefore)} → ${formatBytes(totalAfter)} (hemat ${formatBytes(saving)}, ${(100 - (totalAfter / totalBefore * 100)).toFixed(1)}%)`);
    }
  });

// Helper untuk format bytes jadi KB/MB
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

program.parse(process.argv);