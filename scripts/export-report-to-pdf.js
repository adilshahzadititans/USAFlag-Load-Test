#!/usr/bin/env node
// Simple HTML → PDF exporter using Puppeteer.
// Usage:
//   node scripts/export-report-to-pdf.js [inputHtmlPath] [outputPdfPath]
// Defaults:
//   inputHtmlPath: full-spectrum-3hour-test.html
//   outputPdfPath: full-spectrum-3hour-test.pdf

const fs = require('fs');
const path = require('path');

async function main() {
  const inputArg = process.argv[2] || 'full-spectrum-3hour-test.html';
  const outputArg = process.argv[3] || 'full-spectrum-3hour-test.pdf';

  const inputPath = path.resolve(process.cwd(), inputArg);
  const outputPath = path.resolve(process.cwd(), outputArg);

  if (!fs.existsSync(inputPath)) {
    console.error(`Input HTML not found: ${inputPath}`);
    process.exit(1);
  }

  let puppeteer;
  try {
    puppeteer = require('puppeteer');
  } catch (e) {
    console.error('Missing dependency: puppeteer. Install with:\n  npm i puppeteer --save-dev');
    process.exit(1);
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  });

  try {
    const page = await browser.newPage();

    // Load local file with file:// protocol
    const fileUrl = `file://${inputPath.replace(/\\/g, '/')}`;
    await page.goto(fileUrl, { waitUntil: 'networkidle0', timeout: 120000 });

    // Expand viewport for wide dashboards
    await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 2 });

    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '12mm', right: '10mm', bottom: '12mm', left: '10mm' },
      preferCSSPageSize: false,
      landscape: false,
    });

    console.log(`PDF saved: ${outputPath}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


