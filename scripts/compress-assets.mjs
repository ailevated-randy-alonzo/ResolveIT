// Precompress only public, fingerprinted build assets. No API or user data.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { brotliCompress, gzip, constants } from "node:zlib";
import { promisify } from "node:util";
import { resolve } from "node:path";

const root = resolve("dist/web/assets");
const br = promisify(brotliCompress);
const gz = promisify(gzip);
const files = (await readdir(root)).filter(name => /-[A-Za-z0-9_-]{8}\.(?:js|css)$/.test(name));
let original = 0, brotli = 0, gzipped = 0;
for (const file of files) {
  const content = await readFile(resolve(root, file));
  const [compressedBr, compressedGz] = await Promise.all([
    br(content, { params: { [constants.BROTLI_PARAM_QUALITY]: 8 } }),
    gz(content, { level: 9 }),
  ]);
  await Promise.all([
    writeFile(resolve(root, file + ".br"), compressedBr),
    writeFile(resolve(root, file + ".gz"), compressedGz),
  ]);
  original += content.length;
  brotli += compressedBr.length;
  gzipped += compressedGz.length;
}
console.log(`Precompressed ${files.length} public assets: ${(original / 1024).toFixed(1)} KiB → ${(brotli / 1024).toFixed(1)} KiB Brotli / ${(gzipped / 1024).toFixed(1)} KiB gzip.`);

// Resolve the fingerprinted Latin font from this build rather than hardcoding
// a hash. Other Unicode subsets remain available through the original CSS.
const latinFont = (await readdir(root)).find(name => /^inter-latin-wght-normal-[A-Za-z0-9_-]{8}\.woff2$/.test(name));
if (latinFont) {
  const documentPath = resolve("dist/web/index.html");
  const html = await readFile(documentPath, "utf8");
  const preload = '<link rel="preload" as="font" type="font/woff2" href="/assets/' + latinFont + '" crossorigin>';
  if (!html.includes(preload)) {
    await writeFile(documentPath, html.replace("</head>", "  " + preload + "\n  </head>"));
  }
  console.log("Preloaded local Latin Inter font.");
}
