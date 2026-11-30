import { nameOf, squash } from './data';
import { currentLang, isZh } from './i18n';
import type { Product } from './person';

/* Boxes the site knows: a product with several ingredients whose label is
   on a public record, filled in from that record so it needn't be copied
   off the box by hand. Each one names the country it is sold in and where
   its amounts were read, and the form says to check them against the box in
   hand, since what's in a box differs by country and by year.

   Amounts are per one tablet (or one mL), as the product form keeps them:
   the label's daily amount divided by the tablets (or mL) it is in, the
   salt as the label names it. An ingredient the catalogue has goes by its
   id; one it hasn't, by its name in each language. */

export interface KnownPart {
    /** The catalogue id, or (with `zh`) a name the catalogue hasn't. */
    substance: string;
    name: string;
    zh?: string;
    zhHans?: string;
    /** The salt as on the label, shown beside the name where it differs. */
    label: string;
    amount: number;
    unit: string;
}

export interface KnownProduct {
    id: string;
    /** As on the box. */
    name: string;
    /** What it is in each language, for the list. */
    what: { en: string; zh: string; zhHans: string };
    /** Names it is searched by: the box's, the maker's, a nickname. */
    aliases: string[];
    country: string;
    per: Product['per'];
    parts: KnownPart[];
    /** The label's own reference amount: '12 tablets (an adult’s day)'. */
    labelPer: string;
    source: { name: string; url: string };
}

const PMDA = 'PMDA, package insert';

export const KNOWN_PRODUCTS: KnownProduct[] = [
    {
        // SS製薬's white-rabbit cough tablets. 12錠中（成人1日量）:
        // ジヒドロコデインリン酸塩 30 mg, dl-メチルエフェドリン塩酸塩 50 mg,
        // クロルフェニラミンマレイン酸塩 8 mg, 無水カフェイン 90 mg.
        // 4 tablets a dose, 3 a day, 4 h apart.
        id: 'ss-bron-tablets',
        name: 'エスエスブロン錠',
        what: { en: 'SS Bron tablets, a Japanese cough medicine', zh: '白兔 Bron 止咳錠（日本 SS 製藥）', zhHans: '白兔 Bron 止咳片（日本 SS 制药）' },
        aliases: ['白兔bron', '白兔ブロン', '白兔', 'エスエスブロン錠', 'エスエスブロン', 'ブロン錠', 'ブロン', 'bron', 'ss bron', 'ssbron', 'bron tablets', '白兔止咳'],
        country: 'JP',
        per: 'tablet',
        labelPer: '12',
        parts: [
            { substance: 'dihydrocodeine', name: 'Dihydrocodeine', label: 'ジヒドロコデインリン酸塩', amount: 30 / 12, unit: 'mg' },
            { substance: 'n-methylephedrin', name: 'N-methylephedrin', label: 'dl-メチルエフェドリン塩酸塩', amount: 50 / 12, unit: 'mg' },
            { substance: 'Chlorphenamine', name: 'Chlorphenamine', zh: '氯苯那敏', zhHans: '氯苯那敏', label: 'クロルフェニラミンマレイン酸塩', amount: 8 / 12, unit: 'mg' },
            { substance: 'caffeine', name: 'Caffeine', label: '無水カフェイン', amount: 90 / 12, unit: 'mg' },
        ],
        source: { name: PMDA, url: 'https://www.pmda.go.jp/PmdaSearch/otcDetail/170039_J0601012135_08_01' },
    },
    {
        // The same maker's syrup. 60mL中: ジヒドロコデインリン酸塩 30 mg,
        // グアイフェネシン 170 mg, クロルフェニラミンマレイン酸塩 12 mg,
        // 無水カフェイン 62 mg. 10 mL a dose, 3 a day. No methylephedrine.
        id: 'shin-bron-liquid-ace',
        name: '新ブロン液エース',
        what: { en: 'Shin Bron Liquid Ace, a Japanese cough syrup', zh: '白兔新 Bron 止咳糖漿（日本 SS 製藥）', zhHans: '白兔新 Bron 止咳糖浆（日本 SS 制药）' },
        aliases: ['新ブロン液エース', 'ブロン液', '新ブロン液', 'ブロン', 'bron', 'bron liquid', 'shin bron', '白兔bron', '白兔ブロン', '白兔', '白兔糖浆', '白兔糖漿', '白兔止咳'],
        country: 'JP',
        per: 'mL',
        labelPer: '60',
        parts: [
            { substance: 'dihydrocodeine', name: 'Dihydrocodeine', label: 'ジヒドロコデインリン酸塩', amount: 30 / 60, unit: 'mg' },
            { substance: 'Guaifenesin', name: 'Guaifenesin', zh: '愈創甘油醚', zhHans: '愈创甘油醚', label: 'グアイフェネシン', amount: 170 / 60, unit: 'mg' },
            { substance: 'Chlorphenamine', name: 'Chlorphenamine', zh: '氯苯那敏', zhHans: '氯苯那敏', label: 'クロルフェニラミンマレイン酸塩', amount: 12 / 60, unit: 'mg' },
            { substance: 'caffeine', name: 'Caffeine', label: '無水カフェイン', amount: 62 / 60, unit: 'mg' },
        ],
        source: { name: PMDA, url: 'https://www.pmda.go.jp/PmdaSearch/otcDetail/170039_J0601012517_12_01' },
    },
];

export const knownProduct = (id: string) => KNOWN_PRODUCTS.find(p => p.id === id);

/** The known products a search finds, best first: a name said in full
 *  before one begun, and at least two letters typed (one kanji). */
export function searchKnownProducts(query: string): KnownProduct[] {
    const q = squash(query);
    if (!q || (q.length < 2 && !/[぀-鿿]/.test(q))) return [];
    const scored: { p: KnownProduct; score: number }[] = [];
    for (const p of KNOWN_PRODUCTS) {
        let score = 0;
        for (const a of [p.name, ...p.aliases]) {
            const s = squash(a);
            if (s === q) score = Math.max(score, 3);
            else if (s.startsWith(q)) score = Math.max(score, 2);
            else if (q.length >= 2 && s.includes(q)) score = Math.max(score, 1);
        }
        if (score) scored.push({ p, score });
    }
    // Equal matches keep the list's order: the tablets first.
    return scored.sort((a, b) => b.score - a.score).map(x => x.p);
}

/** A known product's ingredients as the product form writes them, named in
 *  the reader's language. */
export const knownParts = (p: KnownProduct) =>
    p.parts.map(q => ({ substance: q.substance, name: q.zh ? nameOf({ name: q.name, zh: q.zh, zhHans: q.zhHans }) : q.name, amount: q.amount, unit: q.unit }));

/** What a known product is, in the reader's language. */
export const knownWhat = (p: KnownProduct) => (!isZh() ? p.what.en : currentLang() === 'zh-Hans' ? p.what.zhHans : p.what.zh);
