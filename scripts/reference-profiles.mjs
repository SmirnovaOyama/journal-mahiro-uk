// Apply sourced profiles after upstream enrichment so the catalogue and its
// search index keep the same IDs across refreshes (including journal links).
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const write = (path, data) => fs.writeFileSync(path, JSON.stringify(data));
const indexPath = 'public/data/index.json';
const index = read(indexPath);
const profiles = read('scripts/data/reference-profiles.json');

// Class-level emergency signs also apply when the compound in a product
// has not been confirmed. Keep the scope explicit on each affected page.
const dissociativeSafety = {
    source: 'NSW Health drug alert',
    url: 'https://www.health.nsw.gov.au/aod/public-drug-alerts/Pages/ketamine-analogues-nov25.aspx',
    text: 'Dissociative intoxication can impair awareness of pain and surroundings, so a person may fall or overlook an injury. Mixing with alcohol or other sedatives can worsen loss of consciousness. Call emergency services if the person cannot be woken, has a seizure or is breathing abnormally. The frequency of these outcomes for this particular substance is unknown.',
    tr: {
        zh: '解離劑中毒可能使人難以察覺疼痛和周遭環境，因而跌倒或忽略傷勢。與酒精或其他鎮靜劑併用可能加重意識障礙。如果當事人無法喚醒、抽搐或呼吸異常，應立即呼叫急救。這些情況在接觸本物質後的實際發生率尚不清楚。',
        zhHans: '解离剂中毒可能使人难以察觉疼痛和周围环境，因而跌倒或忽略伤势。与酒精或其他镇静剂合用可能加重意识障碍。如果当事人无法唤醒、抽搐或呼吸异常，应立即呼叫急救。这些情况在接触本物质后的实际发生率尚不清楚。',
    },
};

for (const [id, profile] of Object.entries(profiles)) {
    const path = `public/data/substances/${id}.json`;
    let row = index.find(entry => entry.id === id);
    if (!row) {
        if (!profile.entry) throw new Error(`Missing upstream entry: ${id}`);
        row = { id, ...profile.entry, aliases: '', form: 'capsule', status: 'Reference',
            primaryBand: null, primaryDuration: null, richness: 2 };
        index.push(row);
    }
    const detail = fs.existsSync(path) ? read(path) : {
        id, name: row.name, category: row.category, chemicalClass: row.chemicalClass,
        form: row.form, status: row.status, doseUnit: '', doseRows: [], durationRows: [],
        subjectiveEffects: [], combinations: [], citations: [], helpfulLinks: [],
    };
    Object.assign(row, profile.fields);
    Object.assign(detail, profile.fields);
    for (const section of ['uses', 'sideEffects']) {
        if (profile[section]) detail[section] = { ...detail[section], ...profile[section], page: undefined };
    }
    if (profile.safety === 'dissociatives') detail.sideEffects = dissociativeSafety;
    const aliases = new Set([detail.aliases, profile.aliases].filter(Boolean).flatMap(s => s.split(', ')));
    detail.aliases = row.aliases = [...aliases].join(', ');
    detail.summary = profile.summary;
    detail.summarySources = profile.reference.title;
    detail.summaryTr = profile.summaryTr;
    // The imported Wikipedia leads would take precedence over the updated text.
    delete detail.summaryZh;
    delete detail.summaryZhHans;
    for (const ref of [profile.reference, ...(profile.profileUrl ? [{ title: 'SubstanceWiki', url: profile.profileUrl }] : [])]) {
        if (!detail.helpfulLinks.some(link => link.url === ref.url)) {
            detail.helpfulLinks.push({ ...ref, description: detail.name });
        }
    }
    if (id === 'gidazepam' && detail.pharmacology?.body) {
        // The review gives the half-life for desalkylgidazepam, not its parent.
        detail.pharmacology.body = detail.pharmacology.body.filter(item => item.what !== 'halfLife');
    }
    write(path, detail);
}
write(indexPath, index);
