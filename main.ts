import { openSync, fstatSync, readSync, closeSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let name = names[0];
for (let k = 0; k < names.length; k++) {
  if (names[k].endsWith('.in')) { name = names[k]; break; }
}
// Read into a buffer with a sentinel LF past the end: every scan below
// stops at a line end without a separate end-of-buffer check per byte.
const fd = openSync(inDir + '/' + name, 'r');
const n = fstatSync(fd).size;
const buf = Buffer.allocUnsafe(n + 1);
let got = 0;
while (got < n) got += readSync(fd, buf, got, n - got, got);
closeSync(fd);
buf[n] = 10;

// tab[b] packs a byte's checksum step: (multiplier << 6) | value, where
// value is a digit's 0-9 or a letter's 10-35; 0 if not alphanumeric.
// A letter occupies two decimal places, but 100 = 3 (mod 97), so a
// multiplier of 3 keeps the accumulator congruent to the body value
// mod 97 while growing far more slowly, which lets the mod-97
// reduction be deferred longer.
const tab = new Int16Array(256);
for (let b = 48; b <= 57; b++) tab[b] = (10 << 6) | (b - 48);
for (let b = 65; b <= 90; b++) tab[b] = (3 << 6) | (b - 55);
for (let b = 97; b <= 122; b++) tab[b] = (3 << 6) | (b - 87);

let out = Buffer.allocUnsafe(n + 1024);
let op = 0;
let i = 0;

while (i < n) {
  if (op + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
    out.copy(bigger, 0, 0, op);
    out = bigger;
  }
  // First stripped character.
  let b = buf[i];
  while (b === 32) b = buf[++i];
  let c0 = b;
  if (b >= 97 && b <= 122) c0 = b - 32;
  if (c0 < 65 || c0 > 90) {
    // XX INVALID; skip to end of line.
    while (buf[i] !== 10) i++;
    i++;
    out[op] = 88; out[op + 1] = 88; out[op + 2] = 32;
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86; out[op + 6] = 65;
    out[op + 7] = 76; out[op + 8] = 73; out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
    continue;
  }
  i++;
  // Second stripped character.
  b = buf[i];
  while (b === 32) b = buf[++i];
  let c1 = b;
  if (b >= 97 && b <= 122) c1 = b - 32;
  if (c1 < 65 || c1 > 90) {
    while (buf[i] !== 10) i++;
    i++;
    out[op] = 88; out[op + 1] = 88; out[op + 2] = 32;
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86; out[op + 6] = 65;
    out[op + 7] = 76; out[op + 8] = 73; out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
    continue;
  }
  i++;
  // Check digits. Either may be missing (line ends first): then the line
  // is CC INVALID and the LF must not be consumed twice.
  b = buf[i];
  while (b === 32) b = buf[++i];
  let d2 = -1;
  let d3 = -1;
  let ended = b === 10;
  if (!ended) {
    d2 = b - 48;
    i++;
    b = buf[i];
    while (b === 32) b = buf[++i];
    ended = b === 10;
    if (!ended) {
      d3 = b - 48;
      i++;
    }
  }
  let ok = !ended && d2 >= 0 && d2 <= 9 && d3 >= 0 && d3 <= 9;
  // Body: streaming checksum. The rearranged number is body followed by
  // the 6-digit head, so total = body * 10^6 + head, and 10^6 mod 97 = 27.
  let acc = 0;
  let pos = 4;
  if (ok) {
    for (;;) {
      b = buf[i++];
      if (b === 10) break;
      if (b === 32) continue;
      const t = tab[b];
      if (t === 0 || pos === 34) { ok = false; break; }
      acc = acc * (t >> 6) + (t & 63);
      if (acc > 1e14) acc %= 97;
      pos++;
    }
  }
  if (!ok) {
    while (buf[i] !== 10) i++;
    i++;
  }
  const head = (c0 - 55) * 10000 + (c1 - 55) * 100 + d2 * 10 + d3;
  const valid = ok && pos >= 15 && ((acc % 97) * 27 + head) % 97 === 1;
  out[op] = c0; out[op + 1] = c1; out[op + 2] = 32;
  if (valid) {
    out[op + 3] = 86; out[op + 4] = 65; out[op + 5] = 76; out[op + 6] = 73;
    out[op + 7] = 68; out[op + 8] = 10;
    op += 9;
  } else {
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86; out[op + 6] = 65;
    out[op + 7] = 76; out[op + 8] = 73; out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
  }
}

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
try {
  writeFileSync(outDir + '/' + outName, out.subarray(0, op));
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/' + outName, out.subarray(0, op));
}
