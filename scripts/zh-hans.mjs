// Writes the site's 简体中文 from its 正體中文: src/lib/zh-Hans.ts and
// src/lib/zh-Hans-data.ts from src/lib/zh-Hant.ts and zh-Hant-data.ts, and
// each case report's 简体 telling from its 正體 one.
//
//   node scripts/zh-hans.mjs
//
// It is not a character-by-character conversion. Every run of Chinese in
// those files, in a line and in a comment alike, goes through the Chinese
// Wikipedia's own converter at variant=zh-cn, which knows the words part
// ways as well as the characters do (滑鼠 is 鼠标 there, 資訊 is 信息), and
// then through the hand-kept list below, for the places where the site's
// own voice or a drug's common name is not what a general table gives.
//
// Everything else is copied across untouched, so the two files have the
// same keys in the same order and scripts/check-i18n.mjs can read either.
// Run it again whenever the 正體中文 changes.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hansQuotes } from './lib/pairs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(ROOT, 'src/lib');
const REPORTS = path.join(ROOT, 'public/data/reports');
const PAIRS = [
    [path.join(LIB, 'zh-Hant.ts'), path.join(LIB, 'zh-Hans.ts')],
    [path.join(LIB, 'zh-Hant-data.ts'), path.join(LIB, 'zh-Hans-data.ts')],
];
// Every report that has a 正體中文 telling gets a 简体 one beside it.
for (const f of (await fs.readdir(REPORTS).catch(() => [])).filter(f => f.endsWith('.zh-Hant.json')))
    PAIRS.push([path.join(REPORTS, f), path.join(REPORTS, f.replace('.zh-Hant.json', '.zh-Hans.json'))]);
import { HAN, RUN, WORDS, chunks, convert, sleep } from './lib/hans.mjs';

/* Every run of Chinese in all of them, each one asked for once. */
const sources = [];
for (const [from] of PAIRS) sources.push(await fs.readFile(from, 'utf8'));
const runs = [...new Set(sources.join('\n').match(RUN) ?? [])].filter(r => HAN.test(r));
console.log(`${runs.length} runs of Chinese to convert`);

const hans = new Map();
const parts = chunks(runs, 100);
for (const [i, part] of parts.entries()) {
    const out = await convert(part);
    part.forEach((r, k) => hans.set(r, out[k] || r));
    process.stdout.write(`\r${Math.min((i + 1) * 100, runs.length)}/${runs.length}`);
    await sleep(800);
}
console.log();

/** A run in 简体: the converter's, then the hand-kept words. */
const longest = Object.keys(WORDS).sort((a, b) => b.length - a.length);
function simplified(run) {
    let out = hans.get(run) ?? run;
    for (const w of longest) if (out.includes(w)) out = out.split(w).join(WORDS[w]);
    return out;
}

let changed = 0;
for (const [i, [from, to]] of PAIRS.entries()) {
    const out = sources[i].replace(RUN, r => {
        // A placeholder or Latin word can leave a quote in a run with no Han
        // in it, which the converter isn't asked about: its 」 is changed here
        // all the same, as the 「 it closes was in the run before.
        const s = hansQuotes(HAN.test(r) ? simplified(r) : r);
        if (s !== r) changed++;
        return s;
    });
    // A source file says which it is and where it came from; a report is
    // read as data, so nothing is added to it.
    const header = to.endsWith('.ts')
        ? `/* 简体中文, written from ${path.basename(from)} by scripts/zh-hans.mjs. Edit\n   the 正體中文 and run that script again; don't edit this file by hand. */\n\n`
        : '';
    await fs.writeFile(to, header + out);
    console.log(`wrote ${path.relative(ROOT, to)}`);
}
console.log(`${changed} runs differ in 简体中文`);
