// A card's SVG drawn to a PNG and written, on a thread of its own
// (render.mjs hands the cards round). Making the PNG is most of a card's
// cost, and it is all this does.

import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs/promises';
import { parentPort } from 'node:worker_threads';

parentPort.on('message', async ({ svg, fonts, file }) => {
    try {
        const png = new Resvg(svg, { font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: 'Inter' } }).render().asPng();
        await fs.writeFile(file, png);
        parentPort.postMessage(null);
    } catch (e) {
        parentPort.postMessage(`${file}: ${e?.message ?? e}`);
    }
});
