import { expect, test } from '@playwright/test';

test.describe('TraceMind End-to-End Investigation Flow', () => {
  test('register, simulate Scenario A, run AI investigation, and inspect evidence', async ({
    page,
  }) => {
    const uniqueEmail = `e2e-${Date.now()}@tracemind.dev`;

    await page.goto('/register');
    await page.getByPlaceholder('Alex Rivera').fill('E2E Tester');
    await page.getByPlaceholder('alex@company.com').fill(uniqueEmail);
    await page.locator('input[type="password"]').fill('Password123!');
    await page.getByPlaceholder('Production SRE').fill('E2E SRE Workspace');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL('/');
    await page.getByRole('button', { name: /ingest logs \/ simulate incident/i }).click();

    await expect(page).toHaveURL('/logs');
    await page.getByRole('button', { name: /scenario a/i }).click();
    await expect(page.getByText('LOG-1001')).toBeVisible({ timeout: 10_000 });

    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page.getByText(/Database Connection Pool Exhaustion/i)).toBeVisible();
    await page.getByRole('link', { name: 'Investigate' }).first().click();

    await expect(page.getByText(/Confidence:/i)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /LOG-100/i }).first().click();
    await expect(page.getByText('Evidence Explorer')).toBeVisible();
  });
});
