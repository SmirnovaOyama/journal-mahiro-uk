// Apply sourced profiles after upstream enrichment so the catalogue and its
// search index keep the same IDs across refreshes (including journal links).
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const write = (path, data) => fs.writeFileSync(path, JSON.stringify(data));
const indexPath = 'public/data/index.json';
const index = read(indexPath);
const profiles = read('scripts/data/reference-profiles.json');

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
    if (profile.compound) {
        const { cid, formula, molarMass } = profile.compound;
        Object.assign(detail, { formula, molarMass });
        // No CID: PubChem doesn't list it, and RDKit worked out the formula.
        if (cid) row.cid = cid;
        const url = cid && `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`;
        if (url && !detail.helpfulLinks.some(link => link.url === url)) {
            detail.helpfulLinks.push({ title: 'PubChem', description: 'Chemistry, safety and literature', url });
        }
    }
    for (const section of ['pharmacology', 'uses', 'sideEffects']) {
        if (profile[section]) detail[section] = { ...detail[section], ...profile[section], page: undefined };
    }
    detail.routeEvidence = profile.routeEvidence;
    // Timings from the profile become duration rows, so the journal, the
    // session chart and the mix page draw a curve for them too, not only
    // this page. Windows timed from the dose are marked `elapsed`.
    const timed = (profile.routeEvidence ?? []).filter(route => route.phases || route.elapsed);
    const timedRoutes = new Set(timed.map(route => route.roa));
    detail.durationRows = [
        ...detail.durationRows.filter(row => !timedRoutes.has(row.roa)),
        ...timed.map(route => route.phases
            ? { roa: route.roa, ...route.phases }
            : { roa: route.roa, ...route.elapsed, elapsed: true }),
    ];
    detail.mixEvidence = profile.mixEvidence;
    detail.toleranceEvidence = profile.toleranceEvidence;
    detail.effectsEvidence = profile.effectsEvidence;
    if (profile.reportedEffects) {
        const names = new Set(profile.reportedEffects.map(effect => effect.name.toLowerCase()));
        detail.subjectiveEffects = [
            ...profile.reportedEffects,
            ...detail.subjectiveEffects.filter(effect => !names.has(effect.name.toLowerCase())),
        ];
    }
    for (const citation of profile.citations ?? []) {
        if (!detail.citations.some(existing => existing.url === citation.url)) detail.citations.push(citation);
    }
    for (const route of profile.routeEvidence ?? []) {
        for (const passage of [route.amount, route.timing, route.study].filter(Boolean)) {
            if (!detail.helpfulLinks.some(link => link.url === passage.url)) {
                detail.helpfulLinks.push({ title: passage.source, url: passage.url, description: detail.name });
            }
        }
    }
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
