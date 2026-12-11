import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAMPLE_IMAGE_PATH = path.resolve(__dirname, '../src/assets/hero-hospital-queue.jpg');

async function logoutFromNavbar(page) {
  const logoutBtn = page.getByRole('button', { name: /logout/i });
  await logoutBtn.click();
  await page.waitForURL('**/login', { timeout: 10_000 }).catch(() => {});
}

test.describe.serial('QueueLess End-to-End Role Journeys', () => {
  test('Patient registers, books token, verifies position & session persistence', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('E2E Patient One');
    await page.getByLabel(/phone number/i).fill('9888000011');
    await page.getByLabel(/email address/i).fill('e2e.patient1@queueless.test');
    await page.getByLabel(/^password/i).fill('Password123');
    await page.getByLabel(/confirm password/i).fill('Password123');
    await page.getByRole('button', { name: /register as patient/i }).click();

    await expect(page).toHaveURL(/\/patient$/);
    await expect(page.getByText(/welcome, e2e patient one/i)).toBeVisible();

    // Book General Medicine token
    const gmCard = page.locator('.ql-card', { hasText: 'General Medicine' }).first();
    await gmCard.getByRole('button', { name: /^book token$/i }).click();

    await expect(page.getByText('GM-001').first()).toBeVisible();
    await expect(page.getByText(/pos #1/i).first()).toBeVisible();

    // Reload and verify JWT session and active token persist
    await page.reload();
    await expect(page).toHaveURL(/\/patient$/);
    await expect(page.getByText('GM-001').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Receptionist logs in, issues walk-in token, filters, and cancels walk-in token', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email or phone/i).fill('9990000002');
    await page.getByLabel(/^password/i).fill('Password123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/receptionist$/);
    await expect(page.locator('text=GM-001 >> visible=true').first()).toBeVisible();

    // Register walk-in patient
    await page.getByRole('button', { name: /register walk-in/i }).click();
    await page.getByLabel(/patient name/i).fill('E2E Walkin Guest');
    await page.getByLabel(/phone number/i).fill('9888000022');
    await page.getByRole('button', { name: /generate walk-in token/i }).click();

    await expect(page.getByText(/walk-in token gm-002 issued/i)).toBeVisible();
    await expect(page.locator('text=GM-002 >> visible=true').first()).toBeVisible();

    // Filter queue by walk-in name
    const searchInput = page.getByPlaceholder(/search by token, patient name, or phone/i);
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('E2E Walkin Guest');
      await expect(page.locator('text=GM-002 >> visible=true').first()).toBeVisible();
      await searchInput.fill('');
    }

    // Cancel GM-002 walk-in token
    const cancelButtons = page.locator('button:has-text("Cancel") >> visible=true');
    await cancelButtons.last().click();
    const confirmBtn = page.getByRole('button', { name: /confirm/i });
    if (await confirmBtn.isVisible().catch(() => false)) {
      await confirmBtn.click();
    }
    await expect(page.getByText(/gm-002 cancelled/i)).toBeVisible();
  });

  test('Doctor logs in, calls next patient, and completes consultation', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email or phone/i).fill('9990000003');
    await page.getByLabel(/^password/i).fill('Password123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/doctor$/);
    await expect(page.locator('text=GM-001 >> visible=true').first()).toBeVisible();

    await page.getByRole('button', { name: /call next patient/i }).click();
    await expect(page.getByText(/now consulting/i)).toBeVisible();
    await expect(page.locator('text=GM-001 >> visible=true').first()).toBeVisible();

    await page.getByRole('button', { name: /complete consultation/i }).click();
    await expect(page.getByText(/ready for next patient/i)).toBeVisible();
  });

  test('Admin logs in, creates department, creates doctor with photo, and verifies landing page', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email or phone/i).fill('9990000001');
    await page.getByLabel(/^password/i).fill('Password123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/admin$/);

    // Create a department
    await page.getByRole('button', { name: /departments/i }).click();
    await page.getByRole('button', { name: /new department|add department/i }).click();
    await page.getByPlaceholder('e.g., Cardiology').fill('Cardiology');
    await page.getByPlaceholder('e.g., CA', { exact: true }).fill('CA');
    await page.getByRole('button', { name: /create department|save department/i }).click();
    await expect(page.getByText(/cardiology/i).first()).toBeVisible();

    // Create a doctor with profile photo
    await page.getByRole('button', { name: /staff management|staff/i }).first().click();
    await page.getByRole('button', { name: /add staff account/i }).click();

    await page.getByPlaceholder('e.g., Dr. Kavita Rao').fill('Dr. Meera Iyer');
    await page.getByPlaceholder('10-digit phone').fill('9888000033');
    await page.getByPlaceholder('Min 6 characters').fill('DoctorPass123');
    await page.locator('select').filter({ hasText: 'General Medicine (GM)' }).first().selectOption({ label: 'General Medicine (GM)' });
    await page.getByPlaceholder('e.g., General Physician').fill('Internal Medicine');
    await page.getByPlaceholder('e.g., MBBS, MD').fill('MBBS, MD');
    await page.getByPlaceholder('e.g., 8').fill('12');

    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(SAMPLE_IMAGE_PATH);

    await page.locator('form button[type="submit"]').last().click();
    await expect(page.getByText(/dr\. meera iyer/i).first()).toBeVisible();

    // Verify public doctor listing on landing page
    await logoutFromNavbar(page);
    await page.goto('/');
    await expect(page.getByText(/dr\. meera iyer/i).first()).toBeVisible();
  });
});
