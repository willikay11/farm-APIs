#!/usr/bin/env node
// Prints which design export this repo is built against — see
// design/VERSION.json and README.md section 6.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const versionPath = join(repoRoot, 'design', 'VERSION.json');

let version;
try {
  version = JSON.parse(readFileSync(versionPath, 'utf8'));
} catch {
  console.log('No design/ export found yet — nothing to check against.');
  process.exit(0);
}

console.log(`Design export date: ${version.exportedAt}`);
console.log(
  `Canvas:        ${version.canvas.title} (v${version.canvas.version})`,
);
console.log(`               ${version.canvas.url}`);
console.log(
  `Design system: ${version.designSystem.title} (v${version.designSystem.version})`,
);
console.log(`               ${version.designSystem.url}`);
console.log(
  '\nIf the canvas has changed since this date, ask Claude in the design chat',
);
console.log('to "export the latest design for the repo" and re-sync.');
