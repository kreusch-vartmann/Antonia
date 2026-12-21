/**
 * End-to-end: one set as rocket and labyrinth. The child launches the rocket, sees the alien in the
 * album and walks through the labyrinth. Every project uses its own names. Invented data only.
 */
import { expect, test, type Page } from '@playwright/test';
import { a11y, teacherLogin } from './helpers';

test.describe.configure({ mode: 'serial' });

let username = '';
let password = '';
let kidName = '';
let setName = '';

async function tap(page: Page, n: number) {
	for (const d of String(n)) await page.getByRole('button', { name: d, exact: true }).click();
	await page.getByRole('button', { name: 'Fertig' }).click();
}

test('teacher assigns one set as rocket and labyrinth', async ({ page }, testInfo) => {
	const project = testInfo.project.name.replace(/[^a-z0-9]/gi, '');
	kidName = `Rakete${project}`;
	setName = `Weltraum ${project}`;
	await teacherLogin(page);

	await page.goto('/lehrkraft/kinder/neu');
	await page.getByLabel('Vorname *').fill(kidName);
	username = await page.getByLabel('Benutzername *').inputValue();
	password = await page.getByLabel('Passwort *').inputValue();
	await page.getByRole('button', { name: 'Anlegen', exact: true }).click();
	await expect(page.getByText('Das Kind wurde angelegt.')).toBeVisible();

	await page.goto('/lehrkraft/sets/neu');
	await page.getByRole('radio', { name: 'Mal', exact: true }).check({ force: true });
	await page.getByLabel('5er', { exact: true }).check();
	await page.getByText('Feineinstellung').click();
	await page.getByLabel('Faktor bis').fill('2');
	await page.getByLabel('Anzahl der Aufgaben').fill('2');
	await page.getByRole('button', { name: 'Aufgaben erzeugen' }).click();
	await expect(page.getByRole('heading', { name: /Vorschau \(2 Aufgaben\)/ })).toBeVisible();
	await page.getByLabel('Name des Sets').fill(setName);
	await page.getByRole('button', { name: 'Set speichern' }).click();
	await expect(page.getByRole('heading', { name: setName })).toBeVisible();

	await page.getByRole('checkbox', { name: /^Autorennen/ }).uncheck();
	await page.getByRole('checkbox', { name: /^Raketenstart/ }).check();
	await page.getByRole('checkbox', { name: /^Labyrinth/ }).check();
	await page.getByLabel(kidName, { exact: true }).check();
	await page.getByRole('button', { name: 'Zuweisen' }).click();
	await expect(page.getByText('Zugewiesen.')).toBeVisible();
	await a11y(page);
});

test('the child launches the rocket and finds an alien', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(username);
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page.getByRole('heading', { name: `Hallo ${kidName}!` })).toBeVisible();
	await a11y(page);

	await page.getByRole('button', { name: new RegExp(`Raketenstart.*${setName}`) }).click();
	await page.getByRole('link', { name: new RegExp(`${setName} – Normal`) }).click();
	await page.getByRole('button', { name: 'Los!' }).click();
	for (let i = 0; i < 2; i++) {
		const expr = page.locator('.expr');
		await expect(expr).toBeVisible({ timeout: 15_000 });
		await expect(page.locator('.msg.good')).toHaveCount(0, { timeout: 5000 });
		const [, a, b] = /(\d+)\s*·\s*(\d+)/.exec(await expr.innerText())!;
		await tap(page, Number(a) * Number(b));
		if (i === 0) await expect(page.locator('.msg.good')).toBeVisible();
	}
	await expect(page.getByText('Geschafft!')).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText('Foto mit bronzenem Rahmen')).toBeVisible();
	await expect(page.getByText('Neu entdeckt:')).toBeVisible();

	await page.goto('/ueben/vitrine');
	await expect(page.getByRole('heading', { name: 'Raketenstart' })).toBeVisible();
	await expect(page.getByText('1 von 20 Außerirdischen gesichtet')).toBeVisible();
	await page.locator('.album a.slot').first().click();
	await expect(page.getByRole('img', { name: /^Foto: / })).toBeVisible();
	await a11y(page);
});

test('the child walks through the labyrinth and gets a certificate', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(username);
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await page.getByRole('button', { name: new RegExp(`Labyrinth.*${setName}`) }).click();
	await expect(
		page.getByRole('link', { name: new RegExp(`${setName} – Gegen die Zeit`) })
	).toHaveCount(0);
	await page.getByRole('link', { name: new RegExp(`${setName} – Normal`) }).click();
	await page.getByRole('button', { name: 'Los!' }).click();
	const done = page.getByText('Geschafft!');
	for (let i = 0; i < 40 && !(await done.isVisible()); i++) {
		const up = page.getByRole('button', { name: 'Oberer Weg' });
		if (await up.isVisible()) {
			await up.click();
			// The buttons are disabled while the choice travels to the server. Wait until the next
			// fork is ready or a task stands in the way. (A count does not wait for an element,
			// unlike isEnabled, which would wait for the button that has just disappeared.)
			const ready = page.getByRole('button', { name: 'Oberer Weg' }).and(page.locator(':enabled'));
			await expect
				.poll(async () => (await up.count()) === 0 || (await ready.count()) > 0)
				.toBeTruthy();
			continue;
		}
		const expr = page.locator('.expr');
		if (!(await expr.isVisible())) {
			await page.waitForTimeout(300);
			continue;
		}
		await expect(page.locator('.msg.good')).toHaveCount(0, { timeout: 5000 });
		const text = await expr.innerText();
		const m = /(\d+)\s*·\s*(\d+)/.exec(text);
		if (!m) continue;
		await tap(page, Number(m[1]) * Number(m[2]));
		await expect(page.locator('.msg.good').or(done)).toBeVisible();
	}
	await expect(done).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText('Urkunde mit bronzenem Siegel')).toBeVisible();
	await a11y(page);
});
