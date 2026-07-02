import { test as base, type Page } from "@playwright/test";

export async function navigateToManageStudent(page: Page) {
  await page.goto("/teacher/teacher-book/manage-student");
  await page.waitForLoadState("networkidle");
}

export const test = base.extend<{
  authenticatedPage: Page;
}>({
  authenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: "tests/auth.json",
    });
    const page = await context.newPage();
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
    await page.close();
    await context.close();
  },
});

export { expect } from "@playwright/test";
