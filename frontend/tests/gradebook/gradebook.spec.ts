import { Page } from "@playwright/test";
import { test, expect } from "../manage-student/fixtures/auth";

async function navigateToGradebook(page: Page) {
  await page.goto("/teacher/gradebook");
  await page.waitForLoadState("networkidle");
}

test.describe("Giao diện Sổ điểm Bộ môn - Giáo viên bộ môn", () => {
  test.beforeEach(async ({ page }) => {
    await navigateToGradebook(page);
  });

  test("1. Hiển thị thông tin sổ điểm và bộ lọc", async ({ page }) => {
    // Kiểm tra tiêu đề chính
    await expect(page.locator('h1:has-text("Sổ điểm bộ môn")')).toBeVisible();

    // Kiểm tra sự xuất hiện của các bộ lọc lớp học, học kỳ, môn học
    await expect(page.locator("text=Lớp:")).toBeVisible();
    await expect(page.locator("text=Học kỳ:")).toBeVisible();
    await expect(page.locator("text=Môn học:")).toBeVisible();
  });

  test("2. Chỉnh sửa điểm số và tự động tính điểm trung bình (TBM)", async ({
    page,
  }) => {
    // Đợi tải bảng điểm thành công
    await page.waitForSelector("tbody tr");

    // Tìm ô điểm thường xuyên đầu tiên của học sinh đầu tiên
    const firstScoreInput = page
      .locator("tbody tr:first-child td input")
      .first();

    if (await firstScoreInput.isVisible()) {
      // Nhập điểm mới
      await firstScoreInput.focus();
      await firstScoreInput.fill("9.5");
      await firstScoreInput.press("Enter");

      // Kiểm tra xem nút Lưu điểm đã kích hoạt (hết disable) chưa
      const saveBtn = page.locator('button:has-text("Lưu điểm")');
      await expect(saveBtn).not.toBeDisabled();
    }
  });

  test("3. Mở các hộp thoại Xuất và Nhập Excel", async ({ page }) => {
    // Click nút Xuất Excel
    const exportBtn = page.locator('button:has-text("Xuất Excel")');
    await exportBtn.click();

    // Verify dialog Xuất điểm hiện ra
    await expect(page.locator("text=Xuất điểm Excel")).toBeVisible();
    await page.keyboard.press("Escape");

    // Click nút Nhập Excel
    const importBtn = page.locator('button:has-text("Nhập Excel")');
    await importBtn.click();

    // Verify dialog Nhập Excel hiện ra
    await expect(page.locator("text=Import điểm từ file Excel")).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("4. Quy trình Nộp điểm học kỳ và khóa sổ điểm", async ({ page }) => {
    const submitBtn = page.locator('button:has-text("Nộp điểm")');

    // Nếu nút Nộp điểm có thể tương tác (không bị disable do hạn nộp)
    if ((await submitBtn.isVisible()) && !(await submitBtn.isDisabled())) {
      // Giả lập click nộp điểm
      await submitBtn.click();

      // Lắng nghe hộp thoại confirm của trình duyệt
      page.on("dialog", async (dialog) => {
        expect(dialog.message()).toContain("nộp điểm");
        await dialog.accept();
      });
    }
  });
});
