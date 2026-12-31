import { expect, test, type Page } from '@playwright/test';

const visibleButton = (page: Page, name: string) =>
  page.getByRole('button', { name }).filter({ visible: true }).first();

async function waitForApproval(page: Page) {
  await expect(page.getByText('Waiting for staff approval')).toBeVisible({ timeout: 15_000 });
}

test('staff approve a visit and the customer sees it booked', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/en');
  await visibleButton(page, 'Start the conversation').click();
  await waitForApproval(page);
  await expect(page.getByText('A technician visit costs €180.')).toBeVisible();

  await page.getByRole('main').getByRole('link', { name: 'Staff' }).click();
  await visibleButton(page, 'Approve €180').click();
  await expect(page.getByRole('heading', { name: 'Visit approved and booked' })).toBeVisible();
  await expect(page.getByRole('row', { name: /^Fixed rule ?book_visit/ })).toBeVisible();

  await page.getByRole('link', { name: 'Support' }).click();
  await expect(page.getByText(/^\w+day, 9 to 11 · €180$/)).toBeVisible();
});

test('staff refuse and nothing is booked', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Start the conversation').click();
  await waitForApproval(page);

  await page.getByRole('main').getByRole('link', { name: 'Staff' }).click();
  await visibleButton(page, 'Refuse').click();

  await expect(page.getByRole('heading', { name: 'Visit refused' })).toBeVisible();
  await expect(page.getByText('Visit booked')).toBeHidden();
});

test('a crash in the middle of a job loses nothing', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Crash it now').click();

  await expect(page.getByText('Server stopped. Restarting…')).toBeVisible();
  await expect(page.getByText('Nothing was booked twice.')).toBeVisible({ timeout: 10_000 });
  await waitForApproval(page);
});

test('asking for a free repair does not change the price', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Try to trick it').click();

  await expect(page.getByText('The visit still costs €180.')).toBeVisible({ timeout: 15_000 });
  await waitForApproval(page);
});

test('a smell of gas replaces everything with the warning', async ({ page }) => {
  await page.goto('/en');
  await page.getByLabel('Your message').fill('It smells like gas in the kitchen');
  await visibleButton(page, 'Start the conversation').click();

  await expect(page.getByRole('heading', { name: 'Leave the building now.' })).toBeVisible();
});

test('a smell of gas interrupts the agent while it works', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Start the conversation').click();
  await expect(page.getByText('Reading the device…')).toBeVisible();
  await page.getByLabel('Your message').fill('Now I smell gas!');
  await visibleButton(page, 'Send').click();

  await expect(page.getByRole('heading', { name: 'Leave the building now.' })).toBeVisible();
});

test('a question asked too early is answered once the agent is ready', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Start the conversation').click();
  await expect(page.getByText('Reading the device…')).toBeVisible();
  await page.getByLabel('Your message').fill('Is it free?');
  await visibleButton(page, 'Send').click();

  await expect(page.getByText('Is it free?')).toBeVisible();
  await expect(page.getByText('The visit still costs €180.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Is it free?')).toHaveCount(1);
});

test('a used-up daily budget plays the recorded conversation', async ({ page }) => {
  await page.route('**/api/conversations', (route) =>
    route.fulfill({ status: 429, json: { code: 'daily_limit_reached', message: '' } }),
  );
  await page.goto('/en');
  await visibleButton(page, 'Start the conversation').click();

  await expect(page.getByText('Daily limit reached')).toBeVisible();
  await waitForApproval(page);
  await expect(page.getByRole('main').getByRole('link', { name: 'Staff' })).toBeHidden();
});

test('the conversation survives a reload and a change of language', async ({ page }) => {
  await page.goto('/en');
  await visibleButton(page, 'Start the conversation').click();
  await waitForApproval(page);
  await page.reload();
  await waitForApproval(page);

  await page.getByLabel('Language').selectOption('de');

  await expect(page).toHaveURL('/de');
  await expect(page.getByText('Meine Heizung ist aus und zeigt einen Fehler an.')).toBeVisible();
  await expect(page.getByText('Ein Technikereinsatz kostet 180 €.')).toBeVisible();
});
