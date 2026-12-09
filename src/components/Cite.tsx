import React from 'react';
import { ArrowUpRight } from './icons';
import { tr } from '../lib/i18n';

/** One place a line is from: its name, the page there if it's one page
 *  (Wikipedia, Ketamine), and what part it gave where a line has several
 *  (the rows, what it binds to). */
export interface CiteItem {
    name: React.ReactNode;
    page?: string;
    what?: string;
    url?: string;
}

/** "Wikipedia, Ketamine" (Absorption's) or "NHS, FDA label" as the places
 *  they name, each on its own. */
export function citeNames(s: string | undefined): CiteItem[] {
    return (s ?? '')
        .split(/\s*[,;、]\s*/)
        .filter(Boolean)
        .map(name => ({ name }));
}

/** A sentence that says where something is from ("From the NHS.", "出自
 *  英国国家医疗服务体系（NHS）。"), down to the name it gives. */
export function citeSentence(s: string): string {
    return s
        .trim()
        .replace(/^(From\s+(the\s+)?|出自\s*|資料來自\s*|资料来自\s*)/i, '')
        .replace(/[.。]$/, '');
}

/** Where a line is from, the same everywhere: a small label, then each
 *  source as a pill, linked where it has a page. */
export function Cite({ items, label, className = '' }: { items: CiteItem[]; label?: string; className?: string }) {
    const shown = items.filter(i => i.name);
    if (!shown.length) return null;
    return (
        <p className={`cite ${className}`}>
            <span className="cite-label">{label ?? tr('Source')}</span>
            {shown.map((i, k) => {
                const body = (
                    <>
                        {i.what && <span className="cite-what">{i.what}</span>}
                        {/* The name and its arrow are kept whole, on a line of their own if need be. */}
                        <span className="cite-name">
                            <span>{i.name}</span>
                            {i.page && <span className="cite-page">{i.page}</span>}
                            {i.url && <ArrowUpRight size={12} className="cite-arrow" />}
                        </span>
                    </>
                );
                return i.url ? (
                    <a key={k} className="cite-pill" href={i.url} target="_blank" rel="noopener noreferrer">
                        {body}
                    </a>
                ) : (
                    <span key={k} className="cite-pill">
                        {body}
                    </span>
                );
            })}
        </p>
    );
}

/** The mark on anything an AI wrote, so it's never taken for a source. */
export function AiCite({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return (
        <p className={`cite-ai ${className}`}>
            <span className="ai-tag">AI</span>
            <span>{children}</span>
        </p>
    );
}
