// Marks that come in pairs: brackets and quotation marks.
//
// Text that is cut, stripped or converted a piece at a time can lose one
// half of a pair and keep the other. 简体中文 written a run at a time from
// the 正體中文 kept a 」 the run before it had turned into “ (PR #33);
// Wikipedia's plain text drops the part of a template it can't print and
// leaves its bracket; and a parenthesis taken out from inside another one
// takes the other's closing half with it. So every script that writes
// words a reader sees puts its text through mendPairs(), and
// tests/pairs.test.ts reads all of it, the interface and the catalogue in
// each language, for a pair left open.
//
// This is not a fix for wrong words: it only puts back or takes out the
// one mark, where one is plainly missing or left over.

/** Each opening mark and its closing one. ( and （ are one pair in two widths. */
const CLOSE = { '(': ')', '（': '）', '[': ']', '【': '】', '《': '》', '〈': '〉', '「': '」', '『': '』', '“': '”' };
const OPEN = Object.fromEntries(Object.entries(CLOSE).map(([o, c]) => [c, o]));
/** Marks that are one pair whatever the width, written here half-width. */
const NARROW = { '（': '(', '）': ')' };
const kind = ch => NARROW[ch] ?? ch;
const isOpen = ch => ch in CLOSE;
const isClose = ch => ch in OPEN;

const CJK = /[㐀-鿿　-〿＀-￯]/;
/** Where a clause ends: before its comma or full stop, in either writing. */
const isBreak = (s, i) => /[，、；。！？]/.test(s[i]) || (/[,;.!?]/.test(s[i]) && (i + 1 === s.length || /\s/.test(s[i + 1])));

/** Every pair in the text and what's left over, by position. */
function scan(s) {
    const stack = [];
    const pairs = [];
    const strays = [];
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (isOpen(ch)) stack.push(i);
        else if (isClose(ch)) {
            const want = kind(OPEN[ch]);
            const at = stack.findLastIndex(j => kind(s[j]) === want);
            if (at < 0) {
                strays.push(i);
                continue;
            }
            // Any opened inside it and not closed are left open.
            for (const j of stack.splice(at + 1)) strays.push(j);
            pairs.push([stack.pop(), i]);
        }
    }
    return { pairs, strays: [...strays, ...stack].sort((a, b) => a - b) };
}

/** What's wrong with the pairs in the text, in a few words, or null. */
export function unpaired(s) {
    if (!s) return null;
    const { pairs, strays } = scan(s);
    if (strays.length) {
        const i = strays[0];
        return `${isOpen(s[i]) ? 'unclosed' : 'unopened'} ${s[i]} at ${i}: …${s.slice(Math.max(0, i - 20), i + 20)}…`;
    }
    const mixed = pairs.find(([a, b]) => s[b] !== CLOSE[s[a]]);
    if (mixed) return `${s[mixed[0]]} closed by ${s[mixed[1]]}: …${s.slice(mixed[0], mixed[1] + 1).slice(0, 40)}…`;
    return null;
}

/**
 * The text with each pair whole.
 *
 * A closing mark with nothing to close is taken out. An opening mark left
 * open is closed where its clause ends, or straight after the first pair
 * inside it when that comes first (Wikipedia's “（速釋劑型（immediate-release
 * dosage）和…” lost its own ） just there). A pair written in two widths,
 * “(…）”, takes the full width when either half is Chinese and the half
 * width otherwise.
 */
export function mendPairs(s) {
    if (!s || typeof s !== 'string') return s;
    for (let round = 0; round < 50; round++) {
        const { pairs, strays } = scan(s);
        const mixed = pairs.find(([a, b]) => s[b] !== CLOSE[s[a]]);
        if (mixed) {
            const [a, b] = mixed;
            const wide = CJK.test(s[a]) || CJK.test(s[b]);
            const [o, c] = wide ? ['（', '）'] : ['(', ')'];
            s = s.slice(0, a) + o + s.slice(a + 1, b) + c + s.slice(b + 1);
            continue;
        }
        if (!strays.length) return s;
        const i = strays[0];
        if (isClose(s[i])) {
            // A space either side of what goes is one space.
            const cut = s[i - 1] === ' ' && /\s|$/.test(s[i + 1] ?? '') ? 1 : 0;
            s = s.slice(0, i - cut) + s.slice(i + 1);
            continue;
        }
        // Close it: after the first pair inside it, or before its clause's end.
        let at = s.length;
        for (let j = i + 1; j < s.length; j++) {
            const inner = pairs.find(([a]) => a === j);
            if (inner) {
                at = inner[1] + 1;
                break;
            }
            if (isBreak(s, j)) {
                at = j;
                break;
            }
        }
        // Not after a space it would sit outside of.
        while (at > i + 1 && s[at - 1] === ' ') at--;
        s = s.slice(0, at) + CLOSE[s[i]] + s.slice(at);
    }
    return s;
}

/**
 * 简体中文's quotation marks: “…” and ‘…’ where 正體中文 writes 「…」 and
 * 『…』. Whatever writes 简体 from 正體 puts its text through this, since
 * neither Wikipedia's converter (on a run with no Han in it) nor OpenCC
 * changes them.
 */
export const hansQuotes = s =>
    typeof s === 'string' ? s.replaceAll('「', '“').replaceAll('」', '”').replaceAll('『', '‘').replaceAll('』', '’') : s;
