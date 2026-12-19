import { describe, expect, it } from 'vitest';
import {
	addDays,
	parsePeriodChoice,
	periodChoiceFromForm,
	resolvePeriod
} from '#lib/domain/period.ts';

describe('period', () => {
	it('resolves last7 and last14 relative to today', () => {
		expect(resolvePeriod({ kind: 'last7' }, '2026-12-19')).toEqual({
			from: '2026-12-13',
			to: '2026-12-19'
		});
		expect(resolvePeriod({ kind: 'last14' }, '2026-12-19')).toEqual({
			from: '2026-12-06',
			to: '2026-12-19'
		});
	});

	it('resolves a free range, with "today" moving along', () => {
		expect(
			resolvePeriod({ kind: 'range', from: '2026-11-01', to: '2026-11-30' }, '2026-12-19')
		).toEqual({
			from: '2026-11-01',
			to: '2026-11-30'
		});
		expect(resolvePeriod({ kind: 'range', from: '2026-11-01', to: 'today' }, '2026-12-19')).toEqual(
			{
				from: '2026-11-01',
				to: '2026-12-19'
			}
		);
		expect(resolvePeriod({ kind: 'range', from: '2026-11-01', to: 'today' }, '2027-01-05')).toEqual(
			{
				from: '2026-11-01',
				to: '2027-01-05'
			}
		);
	});

	it('adds days across month and year boundaries', () => {
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-12-19', 0)).toBe('2026-12-19');
	});

	it('parses valid choices and rejects invalid ones', () => {
		expect(parsePeriodChoice({ kind: 'last7' })).toEqual({ kind: 'last7' });
		expect(parsePeriodChoice({ kind: 'range', from: '2026-11-01', to: 'today' })).toEqual({
			kind: 'range',
			from: '2026-11-01',
			to: 'today'
		});
		expect(parsePeriodChoice({ kind: 'range', from: '2026-11-01', to: '2026-11-30' })).toEqual({
			kind: 'range',
			from: '2026-11-01',
			to: '2026-11-30'
		});
		expect(parsePeriodChoice(null)).toBeNull();
		expect(parsePeriodChoice('last7')).toBeNull();
		expect(parsePeriodChoice({ kind: 'last30' })).toBeNull();
		expect(parsePeriodChoice({ kind: 'range', from: '01.11.2026', to: 'today' })).toBeNull();
		expect(parsePeriodChoice({ kind: 'range', to: 'today' })).toBeNull();
		expect(parsePeriodChoice({ kind: 'range', from: '2026-11-30', to: '2026-11-01' })).toBeNull();
		expect(parsePeriodChoice({ kind: 'range', from: '2026-11-01', to: '2026-02-30' })).toBeNull();
	});

	it('reads the form, untilToday overrides to', () => {
		const f = new FormData();
		f.set('kind', 'range');
		f.set('from', '2026-11-01');
		f.set('to', '2026-11-30');
		expect(periodChoiceFromForm(f)).toEqual({
			kind: 'range',
			from: '2026-11-01',
			to: '2026-11-30'
		});
		f.set('untilToday', 'on');
		expect(periodChoiceFromForm(f)).toEqual({
			kind: 'range',
			from: '2026-11-01',
			to: 'today'
		});
		const g = new FormData();
		g.set('kind', 'last7');
		expect(periodChoiceFromForm(g)).toEqual({ kind: 'last7' });
	});
});
