import { chromium, type FullConfig } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:5173";
const TEACHER_USERNAME = process.env.TEST_TEACHER_USERNAME ?? "teacher01";
const TEACHER_PASSWORD = process.env.TEST_TEACHER_PASSWORD ?? "Teacher@123";

async function globalSetup(_config: FullConfig) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/auth/login`);
  await page.waitForLoadState("domcontentloaded");

  await page.waitForSelector("#username", {
    state: "visible",
    timeout: 10_000,
  });
  await page.waitForSelector("#password", {
    state: "visible",
    timeout: 10_000,
  });

  await page.locator("#username").fill(TEACHER_USERNAME);
  await page.locator("#password").fill(TEACHER_PASSWORD);
  await page.locator('button[type="submit"]').click();

  await page.waitForURL("**/teacher", { timeout: 20_000 });
  await page.waitForLoadState("domcontentloaded");

  await context.storageState({ path: "tests/auth.json" });
  await browser.close();
}

export default globalSetup;
