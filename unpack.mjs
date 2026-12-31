// Unpacks the programs for one system and checks them: node unpack.mjs <triple> [folder]
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = dirname(fileURLToPath(import.meta.url));
const sums = readFileSync(join(root, 'SHA256SUMS'), 'utf8').trim().split('\n').map(line => line.split('  '));
const [triple, out = '.'] = process.argv.slice(2);
const mine = sums.filter(([, file]) => file.startsWith(`${triple}/`));
if (!mine.length) throw new Error(`Usage: node unpack.mjs <${[...new Set(sums.map(([, file]) => file.split('/')[0]))].join(' | ')}> [folder]`);
for (const [sum, file] of mine) {
    const bytes = gunzipSync(readFileSync(join(root, 'prebuilt', `${file}.gz`)));
    if (createHash('sha256').update(bytes).digest('hex') !== sum) throw new Error(`${file} does not match its checksum`);
    const to = join(out, file);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, bytes, { mode: 0o755 });
    console.log(to);
}
