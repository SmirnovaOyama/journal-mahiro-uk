import PixelCat from './PixelCat';
import { External } from './icons';
import { tr } from '../lib/i18n';

/* A song on a few substances' pages, chosen by the site's owner: a card
   that opens it on YouTube. Nothing of YouTube's is loaded here (no
   player, no thumbnail), so the page asks nothing of Google until the
   card is tapped. */

const SONGS: Record<string, { video: string; line: string }> = {
    water: { video: 'hMmZF3oz4LQ', line: 'Have some water, and a song.' },
    zolpidem: { video: 'iIgngiAgA_Y', line: 'Took it? Then off to sleep.' },
    'estradiol-valerate': { video: 'o1WXFxHXieM', line: 'Wanting to be cute.' },
};


export function SongCard({ id }: { id: string }) {
    const song = SONGS[id];
    if (!song) return null;
    return (
        <a href={`https://www.youtube.com/watch?v=${song.video}`} target="_blank" rel="noreferrer" className="song-card m-appear mt-5 no-underline">
            <span className="song-play" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                </svg>
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-xs text-[var(--text-muted)]">{tr('A song for this page')}</span>
                <span className="mt-0.5 block text-sm font-semibold text-[var(--text)]">{tr(song.line)}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--accent-ink)]">
                    {tr('Listen on YouTube')}
                    <External size={12} />
                </span>
            </span>
            <span className="song-cat" aria-hidden="true">
                <PixelCat pose={id === 'zolpidem' ? 'loaf' : 'donut'} size={56} />
            </span>
        </a>
    );
}
