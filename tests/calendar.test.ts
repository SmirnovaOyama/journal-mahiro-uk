import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOf, byDay, dayKey, firstDayOf, monthKey, monthsOf, weeksOf, type Month } from '../src/lib/calendar';

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m, d, h, min).getTime();
const keys = (ms: Month[]) => ms.map(monthKey);

test('the week starts on Sunday in Taiwan, and on Monday otherwise', () => {
    assert.equal(firstDayOf('zh-TW'), 0);
    assert.equal(firstDayOf('zh-CN'), 1);
    assert.equal(firstDayOf('en-GB'), 1);
});

test('a month is laid out in weeks from the first day of the week', () => {
    // 1 December 2026 is a Tuesday.
    const sunday = weeksOf({ y: 2026, m: 11 }, 0);
    assert.deepEqual(sunday[0], [null, null, 1, 2, 3, 4, 5]);
    assert.deepEqual(sunday[4], [27, 28, 29, 30, 31, null, null]);
    const monday = weeksOf({ y: 2026, m: 11 }, 1);
    assert.deepEqual(monday[0], [null, 1, 2, 3, 4, 5, 6]);
    assert.equal(monday.length, 5);
    assert.ok(monday.every(w => w.length === 7));
});

test('a February that starts on the first day of the week fills four weeks exactly', () => {
    // 1 February 2026 is a Sunday.
    assert.equal(weeksOf({ y: 2026, m: 1 }, 0).length, 4);
    assert.equal(weeksOf({ y: 2026, m: 1 }, 1).length, 5);
});

test('the months run from this one back to the first session’s, across a new year', () => {
    assert.deepEqual(keys(monthsOf([at(2025, 10, 20), at(2026, 0, 3)], at(2026, 1, 6))), ['2026-02', '2026-01', '2025-12', '2025-11']);
});

test('a session logged ahead of today brings its month in', () => {
    assert.deepEqual(keys(monthsOf([at(2026, 11, 1), at(2027, 0, 2)], at(2026, 11, 6))), ['2027-01', '2026-12']);
});

test('months with nothing in them fold into one line, but this month is always drawn', () => {
    const months = monthsOf([at(2026, 5, 10), at(2026, 9, 2)], at(2026, 11, 6));
    const used = new Set(['2026-06', '2026-10']);
    const blocks = blocksOf(months, mo => used.has(monthKey(mo)), at(2026, 11, 6));
    assert.deepEqual(
        blocks.map(b => ('gap' in b ? `${monthKey(b.gap[0])}..${monthKey(b.gap[1])}` : monthKey(b.month))),
        ['2026-12', '2026-11..2026-11', '2026-10', '2026-07..2026-09', '2026-06'],
    );
});

test('a session belongs to the day it began, even if it runs past midnight', () => {
    const late = { id: 'a', start: at(2026, 11, 4, 23, 30), end: at(2026, 11, 5, 2) };
    const next = { id: 'b', start: at(2026, 11, 5, 20), end: at(2026, 11, 5, 22) };
    const early = { id: 'c', start: at(2026, 11, 5, 9), end: at(2026, 11, 5, 10) };
    const days = byDay([next, late, early]);
    assert.deepEqual(days.get('2026-12-04')?.map(s => s.id), ['a']);
    // The day's sessions in the order they began.
    assert.deepEqual(days.get('2026-12-05')?.map(s => s.id), ['c', 'b']);
    assert.equal(dayKey(at(2026, 0, 9)), '2026-01-09');
});
