import PixelCat from './PixelCat';
import { External } from './icons';
import { tr } from '../lib/i18n';

/* A song on a few substances' pages, chosen by the site's owner: a picture
   that opens it on YouTube. The picture is drawn here (a night sky, a
   glass of water, the flag's colours) or one kept on this site, never
   YouTube's thumbnail, so nothing of YouTube's loads until it's tapped. */

type Scene = 'water' | 'night' | 'flag';

/** `image`: a picture of the song's own, kept on this site, in place of the
 *  drawn one; `top`: cropped from its top, where its title is; `raw`: the
 *  song's own name, the same in every language. */
type Song = { video: string; line: string; scene: Scene; image?: string; top?: boolean; raw?: boolean };

export const SONGS: Record<string, Song> = {
    water: { video: 'hMmZF3oz4LQ', line: 'Water', raw: true, scene: 'water', image: '/songs/water.jpg' },
    zolpidem: { video: 'iIgngiAgA_Y', line: 'Took it? Then off to sleep.', scene: 'night', image: '/songs/take-it-and-sleep.jpg', top: true },
    'estradiol-valerate': { video: 'o1WXFxHXieM', line: 'Wanting to be cute.', scene: 'flag', image: '/songs/wanting-to-be-cute.jpg' },
    alcohol: { video: 'hvhY4bIK7X8', line: 'A friend’s wine.', scene: 'night', image: '/songs/friends-wine.jpg' },
};

/** A song on every entry of a category, one picture shared by all of them. */
export const CATEGORY_SONGS: Record<string, Song> = {
    Opioid: { video: 'dKSqw-yVCo4', line: 'can’t be waiting anymore?', raw: true, scene: 'night', image: '/songs/cant-be-waiting-anymore.jpg' },
};

export const ALL_SONGS = [...Object.values(SONGS), ...Object.values(CATEGORY_SONGS)];

function Art({ scene }: { scene: Scene }) {
    if (scene === 'night')
        return (
            <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id="song-night" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#1f2350" />
                        <stop offset="1" stopColor="#4a3f7a" />
                    </linearGradient>
                </defs>
                <rect width="320" height="180" fill="url(#song-night)" />
                {[[40, 30], [90, 60], [150, 25], [205, 50], [255, 22], [290, 70], [60, 100], [180, 95]].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} fill="#fff" opacity={0.85} />
                ))}
                <circle cx="252" cy="58" r="26" fill="#fde7a9" />
                <circle cx="264" cy="50" r="24" fill="#2b2c5e" />
            </svg>
        );
    if (scene === 'water')
        return (
            <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
                <defs>
                    <linearGradient id="song-water" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#d9f1ff" />
                        <stop offset="1" stopColor="#8fd0f5" />
                    </linearGradient>
                </defs>
                <rect width="320" height="180" fill="url(#song-water)" />
                <path d="M0 128 Q40 116 80 128 T160 128 T240 128 T320 128 V180 H0Z" fill="#6cbfee" opacity="0.55" />
                <path d="M0 144 Q40 132 80 144 T160 144 T240 144 T320 144 V180 H0Z" fill="#4aa9e3" opacity="0.6" />
                {[[230, 40, 10], [262, 70, 7], [210, 82, 5]].map(([x, y, r], i) => (
                    <path key={i} d={`M${x} ${y - r * 1.6} C${x + r} ${y - r * 0.3} ${x + r} ${y + r} ${x} ${y + r} C${x - r} ${y + r} ${x - r} ${y - r * 0.3} ${x} ${y - r * 1.6}Z`} fill="#fff" opacity="0.9" />
                ))}
            </svg>
        );
    const FLAG = ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'];
    return (
        <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {FLAG.map((c, i) => (
                <rect key={i} y={i * 36} width="320" height="36" fill={c} opacity="0.75" />
            ))}
            {[[236, 46, 1], [270, 84, 0.7], [220, 108, 0.55]].map(([x, y, k], i) => (
                <path
                    key={i}
                    transform={`translate(${x} ${y}) scale(${k})`}
                    d="M0 8 C-14 -6 -26 10 0 26 C26 10 14 -6 0 8Z"
                    fill="#e8658c"
                />
            ))}
        </svg>
    );
}

export const songName = (x: { line: string; raw?: boolean }) => (x.raw ? x.line : tr(x.line));

export function SongCard({ id, category }: { id: string; category?: string }) {
    const song = SONGS[id] ?? (category ? CATEGORY_SONGS[category] : undefined);
    if (!song) return null;
    return (
        <a href={`https://www.youtube.com/watch?v=${song.video}`} target="_blank" rel="noreferrer" className="song-card m-appear mt-5 block no-underline">
            <span className="song-art">
                {song.image ? <img src={song.image} alt="" className={`absolute inset-0 h-full w-full object-cover ${song.top ? 'object-top' : ''}`} loading="lazy" /> : <Art scene={song.scene} />}
                <span className="song-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="40" height="40">
                        <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                    </svg>
                </span>
                {!song.image && (
                    <span className="song-cat" aria-hidden="true">
                        <PixelCat pose={song.scene === 'night' ? 'loaf' : 'donut'} size={72} />
                    </span>
                )}
            </span>
            <span className="mt-2.5 flex items-start justify-between gap-3">
                <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[var(--text)]">{songName(song)}</span>
                    <span className="cite !mt-1">
                        <span className="cite-label">{tr('Source')}</span>
                        <span className="cite-pill">YouTube</span>
                    </span>
                </span>
                <External size={14} className="mt-1 shrink-0 text-[var(--text-muted)]" />
            </span>
        </a>
    );
}
