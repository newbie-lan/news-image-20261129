// News Image 20261129 v2 — entry program (Node 22, standard library only).
//
// The front page itself lives beside this file as entry.png: a visual
// newspaper page for Sunday 29 November 2026, six illustrated stories
// (Spain votes right, Pakistan's troops for Saudi Arabia, tankers hit by
// mines in Hormuz, Russia's drone war, 2,000 migrants reach Crete,
// Netanyahu's unity bid collapses). This program's only job is to carry
// that picture to the grader's output file, /output/entry.png (or
// $MAKEFUN_OUTPUT_DIR/entry.png when the variable is set), byte for byte.
//
// Before it copies anything it reads the picture's header and refuses to
// run when the picture is not a PNG, is larger than 1 MiB, or is larger
// than 1024 by 1024 pixels, so a bad picture fails loudly here instead
// of reaching the judge. After the copy it reads the target back and
// checks the size and the header match, so a short write is caught too.
// A good picture copies identically on every run: the program has no
// network, no clock and no randomness anywhere in it.
//
// Run it: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE = 'entry.png';
const MAX_BYTES = 1024 * 1024; // 1 MiB
const MAX_SIDE = 1024; // pixels

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, IMAGE);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, IMAGE);

// The first 24 bytes of a PNG are its 8-byte signature and then the IHDR
// chunk: four length bytes, the letters IHDR, and the width and height
// as big-endian 32-bit numbers. Anything else is not a PNG at all.
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function readPngSize(head: Buffer): { width: number; height: number } | null {
  if (head.length < 24) return null;
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (head[i] !== PNG_SIGNATURE[i]) return null;
  }
  if (head.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

const sourceBytes = statSync(source).size;
const sourceHead = readFileSync(source).subarray(0, 24);
const sourceSize = readPngSize(sourceHead);

const faults: string[] = [];
if (sourceSize === null) faults.push(`${IMAGE} is not a PNG file`);
if (sourceBytes > MAX_BYTES) {
  faults.push(`${IMAGE} is ${sourceBytes.toLocaleString('en-US')} bytes, over the ${MAX_BYTES.toLocaleString('en-US')} byte cap`);
}
if (sourceSize !== null && (sourceSize.width > MAX_SIDE || sourceSize.height > MAX_SIDE)) {
  faults.push(`${IMAGE} is ${sourceSize.width}x${sourceSize.height} pixels, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
}
if (faults.length > 0) {
  for (const fault of faults) console.error(`main.ts: refusing ${IMAGE}: ${fault}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Read the copy back: same byte count and same picture size, or the run
// is a failure and says so instead of pretending it wrote the picture.
const writtenBytes = statSync(target).size;
const writtenHead = readFileSync(target).subarray(0, 24);
const writtenSize = readPngSize(writtenHead);
if (
  writtenBytes !== sourceBytes ||
  writtenSize === null ||
  writtenSize.width !== sourceSize!.width ||
  writtenSize.height !== sourceSize!.height
) {
  console.error(
    `main.ts: copy check failed for ${target}: wrote ${writtenBytes.toLocaleString('en-US')} bytes, expected ${sourceBytes.toLocaleString('en-US')}`,
  );
  process.exit(1);
}
console.log(`main.ts: wrote ${target} (${sourceBytes.toLocaleString('en-US')} bytes, ${sourceSize!.width}x${sourceSize!.height} pixels)`);
