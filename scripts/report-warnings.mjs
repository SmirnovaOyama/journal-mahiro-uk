// Sets the warnings that rest on a first-hand report told in full on the
// site (scripts/lib/case-reports.mjs) on the substances they're about, each
// linking to its report. Runs after everything else that writes
// public/data/substances, so no later step drops them.
//
//   node scripts/report-warnings.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPORT_WARNINGS } from './lib/case-reports.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUB = path.join(ROOT, 'public/data/substances');

for (const [id, said] of Object.entries(REPORT_WARNINGS)) {
  const file = path.join(SUB, `${id}.json`);
  const d = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
  if (!d) {
    console.warn(`  ${id}: no such substance, its report warnings are not set`);
    continue;
  }
  d.warnings = [...(d.warnings ?? []).filter((w) => !said.some((r) => r.report === w.report)), ...said];
  await fs.writeFile(file, JSON.stringify(d), 'utf8');
  console.log(`  ${id} ← ${said.map((w) => w.report).join(', ')}`);
}
