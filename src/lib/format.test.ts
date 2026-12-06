import { describe, expect, it } from 'vitest';
import { truncate } from './format';

describe('truncate', () => {
	it('keeps short texts', () => {
		expect(truncate('Kurz und gut', 80)).toBe('Kurz und gut');
		expect(truncate('a'.repeat(80), 80)).toBe('a'.repeat(80));
	});

	it('cuts at a word boundary', () => {
		expect(truncate('Wir üben das Ergänzen zum nächsten Zehner heute', 30)).toBe(
			'Wir üben das Ergänzen zum…'
		);
	});

	it('cuts a very long word hard', () => {
		expect(truncate('x'.repeat(100), 10)).toBe(`${'x'.repeat(10)}…`);
	});

	it('collapses whitespace and drops trailing punctuation', () => {
		expect(truncate('Erst   das,\nund dann, später das andere', 14)).toBe('Erst das, und…');
	});
});
