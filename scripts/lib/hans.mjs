// Wikipedia's own converter into 简体 (variant=zh-cn), and the words the
// site puts in place of what it leaves: shared by scripts/zh-hans.mjs and
// scripts/ai-check.mjs.

import { hansQuotes, mendPairs } from './pairs.mjs';

const UA = 'substance-reference-sync/1.0 (harm-reduction reference; contact via site)';
const API = 'https://zh.wikipedia.org/w/api.php';

/* Where the mainland's reader is better served by another word than the
   converter's. Applied to the converted line, longest first, so a longer
   phrase wins over a word inside it. Each left side is 简体 as the
   converter leaves it; each right side is what goes in its place. */
export const WORDS = {
    // The names Taiwan uses, which scripts/zh-data.mjs gives the catalogue,
    // read oddly on the mainland; here each is the name used there.
    甲基安非他命: '甲基苯丙胺',
    恺他命: '氯胺酮',
    安非他命: '苯丙胺',
    佐沛眠: '唑吡坦',
    派醋甲酯: '哌甲酯',
    丁基原啡因: '丁丙诺啡',
    吩坦尼: '芬太尼',
    美沙冬: '美沙酮',
    卡痛树: '帽柱木',
    // And the words of an interface, which the converter leaves as Taiwan
    // writes them: it changes the characters, not the choice of word, so
    // 儲存 comes out 储存 where the mainland says 保存.
    储存: '保存',
    设定: '设置',
    搜寻: '搜索',
    登入: '登录',
    汇出: '导出',
    汇入: '导入',
    档案: '文件',
    连结: '链接',
    纪录: '记录',
    预设: '默认',
    // And the pharmacology the catalogue uses, where the two places have
    // settled on different words for the same thing.
    正肾上腺素: '去甲肾上腺素',
    再回收抑制剂: '再摄取抑制剂',
    抗组织胺: '抗组胺药',
    茶胺酸: '茶氨酸',
    // Paracetamol, as the catalogue itself names it in each place.
    乙酰胺酚: '对乙酰氨基酚',
    // The iPhone's Shortcuts app goes by another name there.
    捷径: '快捷指令',
    程式码: '代码',
    萤幕: '屏幕',
    // The words the user chose for the link to the Now screen.
    大屏幕显示: '大屏显示',
    大萤幕显示: '大屏显示',
    // The medicines for blood pressure and the heart, as the mainland's
    // doctors and package inserts say them.
    // (The converter changes only runs of Han characters, so a key here
    // never starts with β or α.)
    钙离子通道阻断剂: '钙通道阻滞剂',
    受体阻断剂: '受体阻滞剂',
    通道阻断剂: '通道阻滞剂',
    血管张力素: '血管紧张素',
    摄护腺: '前列腺',
    古柯碱: '可卡因',
    毕索洛尔: '比索洛尔',
    耐比洛: '奈必洛尔',
    心肌梗塞: '心肌梗死',
    心脏衰竭: '心力衰竭',
    气喘: '哮喘',
    促效剂: '激动剂',
    仿单外: '超说明书',
    心律不整: '心律失常',
    姿势性心搏过速症候群: '体位性心动过速综合征',
    心搏过速: '心动过速',
    子痫前症: '子痫前期',
    雷诺氏症: '雷诺现象',
    洗肾: '透析',
    甲状腺机能亢进: '甲状腺功能亢进',
    荷尔蒙: '激素',
    雄性素: '雄激素',
    睾固酮: '睾酮',
    前驱药: '前药',
    矿物皮质素: '盐皮质激素',
    环利尿剂: '袢利尿剂',
    亨利氏环粗段: '髓袢升支粗段',
    钠钾帮浦: '钠钾泵',
    类红斑性狼疮的疾病: '狼疮样综合征',
    心包膜积液: '心包积液',
    日光浴机: '日光浴床',
    类口炎性腹泻肠病: '口炎性腹泻样肠病',
    精胺酸: '精氨酸',
    第二型糖尿病: '2 型糖尿病',
    第一型糖尿病: '1 型糖尿病',
    酪梨: '牛油果',
    抗霉菌药: '抗真菌药',
    速效剂型: '速释剂型',
    速效胶囊: '速释胶囊',
    锭剂: '片剂',
    缓释锭: '缓释片',
    复方锭: '复方片',
    盐锭: '盐片',
    口服锭: '口服片',
};

export const HAN = /[㐀-鿿]/;
// A run of Chinese: Han characters and the punctuation that belongs to them.
export const RUN = /[　-〿㐀-鿿！-･]+/g;

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** One request, waiting out a rate limit (429) or a server error. */
async function post(body, tries = 6) {
    for (let k = 0; k < tries; k++) {
        let res;
        try {
            res = await fetch(API, {
                method: 'POST',
                headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
                body,
                signal: AbortSignal.timeout(60000),
            });
        } catch (e) {
            if (k === tries - 1) throw e;
            await sleep(5000 * (k + 1));
            continue;
        }
        if (res.status === 429 || res.status >= 500) {
            console.warn(`\nconverter said ${res.status}, waiting`);
            await sleep(Number(res.headers.get('retry-after')) * 1000 || 5000 * (k + 1));
            continue;
        }
        if (!res.ok) throw new Error(`parse ${res.status}: ${(await res.text()).slice(0, 200)}`);
        return res;
    }
    throw new Error('parse: gave up after being rate-limited');
}

/** Wikipedia's own conversion of each line into 简体, in order. */
export async function convert(lines) {
    const body = new URLSearchParams({
        action: 'parse',
        format: 'json',
        formatversion: '2',
        contentmodel: 'wikitext',
        prop: 'text',
        disablelimitreport: '1',
        wrapoutputclass: '',
        variant: 'zh-cn',
        // One line each, so the answer's paragraphs line up with the input.
        text: lines.join('\n\n'),
    });
    const html = (await (await post(body)).json()).parse?.text ?? '';
    const out = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m =>
        m[1]
            .replace(/<[^>]*>/g, '')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .trim(),
    );
    if (out.length !== lines.length) throw new Error(`asked for ${lines.length} lines, got ${out.length}`);
    return out;
}


/** Each line in 简体: each run of Chinese in it as the converter writes it
 *  (only those are sent, so nothing in a line is read as wiki markup), then
 *  the hand-kept words. */
export async function toHans(lines, log = () => {}) {
    const longest = Object.keys(WORDS).sort((a, b) => b.length - a.length);
    const runs = [...new Set(lines.flatMap(l => l.match(RUN) ?? []).filter(r => HAN.test(r)))];
    const hans = new Map();
    const parts = chunks(runs, 400);
    for (const [i, part] of parts.entries()) {
        const got = await convert(part);
        part.forEach((r, k) => hans.set(r, got[k] || r));
        log(i + 1, parts.length);
        await sleep(300);
    }
    return lines.map(l => {
        let t = l.replace(RUN, r => hans.get(r) ?? r);
        for (const w of longest) if (t.includes(w)) t = t.split(w).join(WORDS[w]);
        // A 「 beside Latin letters is in a run with no Han, which the
        // converter leaves: 简体 takes its own marks all the same.
        return mendPairs(hansQuotes(t));
    });
}
