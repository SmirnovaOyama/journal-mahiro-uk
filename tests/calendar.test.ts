import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOf, byDay, dateOf, dayKey, firstDayOf, monthKey, monthOfDay, monthsOf, weeksOf, type Month } from '../src/lib/calendar';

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

test('months with nothing in them fold into one summary, but this month is always drawn', () => {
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

test('a start no date can hold is left out, and this month is still drawn', () => {
    const now = at(2026, 11, 6);
    // -1e16 is a finite number, but past what a Date can count.
    assert.ok(Number.isNaN(new Date(-1e16).getTime()));
    assert.deepEqual(keys(monthsOf([-1e16, NaN, at(2026, 10, 2)], now)), ['2026-12', '2026-11']);
    assert.deepEqual(keys(monthsOf([-1e16, NaN, Infinity], now)), ['2026-12']);
    assert.deepEqual(keys(monthsOf([], now)), ['2026-12']);
    const days = byDay([
        { id: 'far', start: -1e16 },
        { id: 'none', start: NaN },
        { id: 'kept', start: at(2026, 10, 2) },
    ]);
    assert.deepEqual([...days.keys()], ['2026-11-02']);
    assert.deepEqual(days.get('2026-11-02')?.map(s => s.id), ['kept']);
});

test('a year of fewer than four digits is its own, the years 0 to 99 too', () => {
    const now = at(2026, 11, 6);
    // 3 January 202: its key, and its month's, as the calendar matches them.
    const old = dateOf(202, 0, 3).getTime();
    assert.equal(dayKey(old), '202-01-03');
    assert.equal(monthOfDay(dayKey(old)), monthKey({ y: 202, m: 0 }));
    const months = monthsOf([old, at(2026, 11, 1)], now);
    assert.deepEqual(months[months.length - 1], { y: 202, m: 0 });
    const used = new Set([...byDay([{ start: old }, { start: at(2026, 11, 1) }]).keys()].map(monthOfDay));
    const blocks = blocksOf(months, mo => used.has(monthKey(mo)), now);
    assert.deepEqual(blocks[blocks.length - 1], { month: { y: 202, m: 0 } });
    assert.equal(blocks.length, 3);
    // The year 50 is not 1950: its 1 January was a Saturday (1950's, a Sunday).
    const utc = new Date(0);
    utc.setUTCFullYear(50, 0, 1);
    assert.equal(utc.getUTCDay(), 6);
    assert.equal(dateOf(50, 0, 1).getFullYear(), 50);
    assert.equal(dateOf(50, 0, 1).getDay(), 6);
    assert.deepEqual(weeksOf({ y: 50, m: 0 }, 1)[0], [null, null, null, null, null, 1, 2]);
    assert.equal(weeksOf({ y: 50, m: 1 }, 1).flat().filter(Boolean).length, 28);
    assert.equal(weeksOf({ y: 52, m: 1 }, 1).flat().filter(Boolean).length, 29);
    assert.equal(dayKey(dateOf(50, 0, 1)), '50-01-01');
    assert.equal(monthOfDay('50-01-01'), monthKey({ y: 50, m: 0 }));
    // Past a month's end the date runs on, as the Date constructor's does.
    assert.equal(dayKey(dateOf(2026, 12, 1)), '2027-01-01');
    assert.equal(dateOf(2026, 1, 0).getDate(), 31);
});

test('a very long record is read in one pass', () => {
    // 300,000 starts ten minutes apart, from 1 January 2020: a spread of
    // this many into Math.max throws a RangeError.
    const first = at(2020, 0, 1, 0);
    const starts = Array.from({ length: 300_000 }, (_, i) => first + i * 600_000);
    assert.throws(() => Math.max(...starts), RangeError);
    const months = monthsOf(starts, at(2026, 11, 6));
    assert.equal(monthKey(months[0]), '2026-12');
    assert.equal(monthKey(months[months.length - 1]), '2020-01');
    assert.equal(months.length, 7 * 12);
    const days = byDay(starts.map((start, i) => ({ id: String(i), start })));
    assert.equal(days.get('2020-01-01')?.length, 144);
});
