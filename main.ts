// News Image 20261129 — entry program (Node 22, standard library only).
//
// Copies the front-page image beside this file to /output/entry.png
// (or $MAKEFUN_OUTPUT_DIR/entry.png outside the grader's container).
// Before copying it checks the picture against the gate limits: it must be
// a PNG of at most 1 MiB and at most 1024 by 1024 pixels. A picture past
// a limit is refused loudly on stderr and nothing is written, so a bad
// image fails the run instead of silently reaching the judge. A good
// picture is copied byte for byte, so repeated runs write identical bytes.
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

// Read the picture's header: the 8-byte PNG signature, then the IHDR
// chunk, whose first eight data bytes are the width and height.
function pngSize(head: Buffer): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (head.length < 24) return null;
  for (let i = 0; i < signature.length; i += 1) {
    if (head[i] !== signature[i]) return null;
  }
  if (head.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

const bytes = statSync(source).size;
const head = readFileSync(source).subarray(0, 24);
const size = pngSize(head);

const problems: string[] = [];
if (size === null) problems.push(`${IMAGE} is not a PNG file`);
if (bytes > MAX_BYTES) problems.push(`${IMAGE} is ${bytes.toLocaleString('en-US')} bytes (max ${MAX_BYTES.toLocaleString('en-US')})`);
if (size !== null && (size.width > MAX_SIDE || size.height > MAX_SIDE)) {
  problems.push(`${IMAGE} is ${size.width}x${size.height} pixels (max ${MAX_SIDE}x${MAX_SIDE})`);
}
if (problems.length > 0) {
  for (const line of problems) console.error(`main.ts: refusing ${IMAGE}: ${line}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Verify the copy: the target must exist, hold the same number of bytes,
// and still parse as the same PNG, so a partial or failed copy is caught
// here instead of reaching the judge.
const written = statSync(target).size;
const writtenHead = readFileSync(target).subarray(0, 24);
const writtenSize = pngSize(writtenHead);
if (written !== bytes || writtenSize === null || writtenSize.width !== size!.width || writtenSize.height !== size!.height) {
  console.error(`main.ts: copy check failed for ${target}: wrote ${written.toLocaleString('en-US')} bytes, expected ${bytes.toLocaleString('en-US')}`);
  process.exit(1);
}
console.log(`main.ts: wrote ${target} (${bytes.toLocaleString('en-US')} bytes, ${size!.width}x${size!.height} pixels)`);
