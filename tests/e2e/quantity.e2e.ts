/**
 * End-to-end: quick recognition ("Blitzblick") – wizard, display, "?" and repeating until solved.
 * Every project uses its own names. Uses only invented demo data.
 */
import { expect, test } from '@playwright/test';
import { a11y, shots, teacherLogin } from './helpers';

test.describe.configure({ mode: 'serial' });

let username = '';
let password = '';
let kidName = '';

test('teacher creates a quick recognition set: the quantity 6 as fingers, dice and dots', async ({
	page
}, testInfo) => {
	const project = testInfo.project.name.replace(/[^a-z0-9]/gi, '');
	kidName = `Menge${project}`;
	await teacherLogin(page);

	await page.goto('/lehrkraft/kinder/neu');
	await page.getByLabel('Vorname *').fill(kidName);
	username = await page.getByLabel('Benutzername *').inputValue();
	password = await page.getByLabel('Passwort *').inputValue();
	await page.getByRole('button', { name: 'Anlegen', exact: true }).click();
	await expect(page.getByText('Das Kind wurde angelegt.')).toBeVisible();

	await page.goto('/lehrkraft/sets/neu');
	await page.getByRole('radio', { name: 'Blitzblick', exact: true }).check({ force: true });
	await page.getByLabel('Oder nur bestimmte Mengen (z. B. 4, 6, 9)').fill('6');
	// fingers, dice and dots are preselected; dienes is not
	await expect(page.getByRole('checkbox', { name: /Fingerbild/ })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: /Würfelbild/ })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: /Punktfeld/ })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: /Dienes-Material/ })).not.toBeChecked();
	await expect(page.getByText('Das sind 3 Aufgaben')).toBeVisible();
	await page.getByLabel('Anzeigedauer').selectOption('1000');
	if (shots) await page.screenshot({ path: `${shots}/b1-wizard.png`, fullPage: true });
	await a11y(page);
	await page.getByRole('button', { name: 'Aufgaben erzeugen' }).click();
	await expect(page.getByRole('heading', { name: /Vorschau \(3 Aufgaben\)/ })).toBeVisible();

	// every task has its own display; only fitting displays are offered
	await expect(page.locator('select[name="d.0.display"]')).toHaveValue('fingers');
	await expect(page.locator('select[name="d.1.display"]')).toHaveValue('dice');
	await expect(page.locator('select[name="d.2.display"]')).toHaveValue('dots');
	await page.locator('input[name="d.0.n"]').fill('7');
	await expect(page.locator('select[name="d.0.display"] option[value="dice"]')).toHaveCount(0);
	await page.locator('input[name="d.0.n"]').fill('6');
	await expect(page.locator('select[name="d.0.display"] option[value="dice"]')).toHaveCount(1);
	await a11y(page);

	await page.getByText('Einstellungen für dieses Set').click();
	await expect(page.getByLabel('Reihenfolge')).toHaveValue('shuffle');
	await page.getByLabel('Reihenfolge').selectOption('fixed');
	// settings that do not apply to quantities are left out
	await expect(page.getByLabel('Tipp zeigen')).toHaveCount(0);
	await expect(page.getByLabel('Zeit pro Aufgabe')).toHaveCount(0);
	await page.getByRole('button', { name: 'Set speichern' }).click();
	await expect(page.getByRole('heading', { name: /^Blitzblick 6/ })).toBeVisible();
	await page.getByText('Einstellungen für dieses Set').click();
	await expect(page.getByLabel('Anzeigedauer bei Blitzblick')).toHaveValue('1000');
	await expect(page.getByLabel('Tipp zeigen')).toHaveCount(0);

	await page.getByLabel(kidName).check();
	await page.getByRole('button', { name: 'Zuweisen' }).click();
	await expect(page.getByText('Zugewiesen.')).toBeVisible();
	await a11y(page);
});

test('child sees the picture briefly, looks again after a mistake and repeats until solved', async ({
	page
}) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(username);
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page.getByRole('heading', { name: `Hallo ${kidName}!` })).toBeVisible();

	await page.getByRole('link', { name: /Blitzblick 6.* – Normal/ }).click();
	await page.getByRole('button', { name: 'Los!' }).click();

	const show = page.getByRole('button', { name: 'Zeigen' });
	const key = (d: string) => page.getByRole('button', { name: d, exact: true });
	const answer = async (d: string) => {
		await key(d).click();
		await page.getByRole('button', { name: 'Fertig' }).click();
	};

	// task 1: fingers. Nothing to see and no keypad before "Zeigen".
	await expect(page.getByText('Schau genau hin!')).toBeVisible({ timeout: 15_000 });
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toHaveCount(0);
	await expect(key('6')).toHaveCount(0);
	await a11y(page);
	if (shots) await page.screenshot({ path: `${shots}/b2-ready.png` });
	await show.click();
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toBeVisible();
	if (shots) await page.screenshot({ path: `${shots}/b3-flash.png` });
	// the picture disappears by itself, then the child answers
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toHaveCount(0, { timeout: 5_000 });
	await expect(page.getByLabel('Antwort')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Weiß ich nicht' })).toBeVisible();
	if (shots) await page.screenshot({ path: `${shots}/b4-answer.png` });
	await a11y(page);

	// wrong answer: the picture stays (without the number), no tip, "Weiter" goes on
	await answer('5');
	await expect(page.getByText('Schau noch einmal genau hin.')).toBeVisible();
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toBeVisible();
	await expect(page.getByText('Tipp')).toHaveCount(0);
	if (shots) await page.screenshot({ path: `${shots}/b5-revealed.png` });
	await expect(key('6')).toHaveCount(0);
	await a11y(page);
	await page.getByRole('button', { name: 'Weiter' }).click();

	// task 2: dice, solved at once
	await expect(page.getByText('Schau genau hin!')).toBeVisible();
	await show.click();
	await expect(page.getByRole('img', { name: 'Würfelbild' })).toBeVisible();
	await expect(page.getByRole('img', { name: 'Würfelbild' })).toHaveCount(0, { timeout: 5_000 });
	await answer('6');

	// task 3: dots, the child does not know ("?")
	await expect(page.getByText('Schau genau hin!')).toBeVisible();
	await show.click();
	await expect(page.getByRole('img', { name: /feld$/ })).toBeVisible();
	await expect(page.getByRole('img', { name: /feld$/ })).toHaveCount(0, { timeout: 5_000 });
	await page.getByRole('button', { name: 'Weiß ich nicht' }).click();
	await expect(page.getByText('Schau noch einmal genau hin.')).toBeVisible();
	await expect(page.getByRole('img', { name: /feld$/ })).toBeVisible();
	await page.getByRole('button', { name: 'Weiter' }).click();

	// the two missed tasks come back later (fingers first), until they are solved
	for (const picture of ['Fingerbild', /feld$/]) {
		await expect(page.getByText('Schau genau hin!')).toBeVisible();
		await show.click();
		await expect(page.getByRole('img', { name: picture })).toBeVisible();
		await expect(page.getByRole('img', { name: picture })).toHaveCount(0, { timeout: 5_000 });
		await answer('6');
	}
	await expect(page.getByText('Geschafft!')).toBeVisible();
	await expect(page.getByLabel('1 von 3 Sternen')).toBeVisible();
	await a11y(page);

	// flawless race: "?" ends it; the picture stays, the number is not given away
	await page.goto('/ueben');
	await page.getByRole('link', { name: /Blitzblick 6.* – Fehlerfrei/ }).click();
	await page.getByRole('button', { name: 'Los!' }).click();
	await expect(page.getByText('Schau genau hin!')).toBeVisible({ timeout: 15_000 });
	await show.click();
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toHaveCount(0, { timeout: 5_000 });
	await page.getByRole('button', { name: 'Weiß ich nicht' }).click();
	await expect(page.getByText('Motorschaden!')).toBeVisible();
	await expect(page.getByRole('img', { name: 'Fingerbild' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Merk dir das!' })).toHaveCount(0);
	if (shots) await page.screenshot({ path: `${shots}/b6-failed.png` });
	await a11y(page);
});

test('teacher sees the question marks in the evaluation', async ({ page }) => {
	await teacherLogin(page);
	const csv = await page.request.get('/lehrkraft/auswertung/export');
	const text = await csv.text();
	expect(text).toContain('Blitzblick 6 · Fingerbild');
	expect(text).toContain('Weiß nicht (?)');
});
