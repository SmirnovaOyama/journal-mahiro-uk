import './setup';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
// The scripts that write the site's words use these too.
import { hansQuotes, mendPairs, unpaired } from '../scripts/lib/pairs.mjs';
import zhHant from '../src/lib/zh-Hant';
import zhHans from '../src/lib/zh-Hans';
import zhHantData, { terms as hantTerms } from '../src/lib/zh-Hant-data';
import zhHansData, { terms as hansTerms } from '../src/lib/zh-Hans-data';

/* Every word a reader sees, the interface and the catalogue in each
   language, has each bracket and quotation mark it opens closed, and
   简体中文 writes its quotation marks as 简体 does. A pair left open is
   one half lost when text was cut, stripped or converted a piece at a
   time (scripts/lib/pairs.mjs says where). */

const DATA = path.join(globalThis.__ROOT__, 'public/data');
/** Text a source cut short itself ("…thien...") can't be expected to close. */
const cutShort = (s: string) => /(\.\.\.|…)$/.test(s.trim());
/** A key whose text is 简体中文. */
const HANS_KEY = /Hans/;

type Found = { where: string; problem: string };

function walk(v: unknown, where: string, hans: boolean, out: Found[]) {
    if (typeof v === 'string') {
        const problem = cutShort(v) ? null : unpaired(v);
        if (problem) out.push({ where, problem });
        if (hans && /[「」『』]/.test(v)) out.push({ where, problem: `正體 quotation marks in 简体: ${v.slice(0, 60)}` });
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`, hans, out));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`, hans || HANS_KEY.test(k), out);
}

const report = (found: Found[]) =>
    found
        .slice(0, 20)
        .map(f => `  ${f.where}: ${f.problem}`)
        .join('\n') + (found.length > 20 ? `\n  and ${found.length - 20} more` : '');

test('the interface closes every pair it opens, in each language', () => {
    const found: Found[] = [];
    for (const [name, dict, hans] of [
        ['zh-Hant', zhHant, false],
        ['zh-Hans', zhHans, true],
        ['zh-Hant-data', zhHantData, false],
        ['zh-Hans-data', zhHansData, true],
        ['zh-Hant-data terms', Object.fromEntries(hantTerms), false],
        ['zh-Hans-data terms', Object.fromEntries(hansTerms), true],
    ] as const) {
        for (const [en, zh] of Object.entries(dict as Record<string, string>)) {
            const p = unpaired(en);
            if (p) found.push({ where: `${name} key ${JSON.stringify(en.slice(0, 40))}`, problem: p });
            walk(zh, `${name} ${JSON.stringify(en.slice(0, 40))}`, hans, found);
        }
    }
    assert.equal(found.length, 0, `\n${report(found)}`);
});

test('the catalogue closes every pair it opens, in each language', () => {
    const found: Found[] = [];
    const files = [
        'index.json',
        'combos.json',
        ...fs.readdirSync(path.join(DATA, 'substances')).map(f => `substances/${f}`),
        ...fs.readdirSync(path.join(DATA, 'reports')).map(f => `reports/${f}`),
    ].filter(f => f.endsWith('.json'));
    for (const f of files) walk(JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')), f, f.includes('zh-Hans'), found);
    assert.equal(found.length, 0, `\n${report(found)}`);
});

test('a closing mark with nothing to close goes', () => {
    assert.equal(mendPairs('丁卡因（INN:tetracaine），又稱Amethocaine），是'), '丁卡因（INN:tetracaine），又稱Amethocaine，是');
    assert.equal(mendPairs('a b) c'), 'a b c');
});

test('an opening mark left open is closed where its clause ends', () => {
    assert.equal(mendPairs('照原样记录“{0}」'), '照原样记录“{0}”');
    assert.equal(mendPairs('没有使用者名称包含“{0}」。'), '没有使用者名称包含“{0}”。');
    assert.equal(mendPairs('in his book PiHKAL (Phenethylamines I Have Known and Loved.'), 'in his book PiHKAL (Phenethylamines I Have Known and Loved).');
    assert.equal(mendPairs('γ-胺基丁酸（英語：γ-Aminobutyric acid，簡稱GABA。'), 'γ-胺基丁酸（英語：γ-Aminobutyric acid），簡稱GABA。');
    // A stop inside a number ends nothing.
    assert.equal(mendPairs('(Ki = 7.3 nM'), '(Ki = 7.3 nM)');
});

test('…or straight after the first pair inside it, when that comes first', () => {
    assert.equal(mendPairs('Tenex（速釋劑型（immediate-release dosage）和Intuniv'), 'Tenex（速釋劑型（immediate-release dosage））和Intuniv');
});

test('a pair in two widths takes the full width beside Chinese', () => {
    assert.equal(mendPairs('丁螺環酮(Buspirone）是'), '丁螺環酮（Buspirone）是');
});

test('text with its pairs whole is left as it is', () => {
    for (const s of ['1-(2-Pyrimidinyl)piperazine (1-PP) is', '「設定」、「帳號」', '例如“tryptamine”。', 'it’s 5 o’clock', '[4.5]decane', ''])
        assert.equal(mendPairs(s), s);
});

test('简体 takes its own quotation marks', () => {
    assert.equal(hansQuotes('它的旧名「羊油醇」，『内』'), '它的旧名“羊油醇”，‘内’');
});
