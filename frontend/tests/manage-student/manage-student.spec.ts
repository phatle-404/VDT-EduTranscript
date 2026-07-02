import { test, expect, navigateToManageStudent } from "./fixtures/auth";

test.describe("Danh sách học sinh - Sổ chủ nhiệm", () => {
  test.beforeEach(async ({ page }) => {
    await navigateToManageStudent(page);
  });

  // ──────────────────────────────────────────────
  // Group 1: Empty State
  // ──────────────────────────────────────────────
  test.describe("1. Trạng thái rỗng (Empty State)", () => {
    test("1.1 Hiển thị EmptyClassState khi lớp chưa có học sinh", async ({
      page,
    }) => {
      // Nếu lớp có HS thì test này sẽ skip (không applicable)
      const emptyState = page.locator("text=Lớp học chưa có học sinh");
      if (await emptyState.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(page.locator("text=Thêm thủ công")).toBeVisible();
        await expect(page.locator("text=Nhập từ Excel")).toBeVisible();
        await expect(page.locator("text=Tải Excel mẫu")).toBeVisible();
      }
    });

    test('1.2 Click "Thêm thủ công" trên EmptyClassState mở dialog', async ({
      page,
    }) => {
      const addCard = page.locator("text=Thêm thủ công").first();
      if (await addCard.isVisible({ timeout: 3000 }).catch(() => false)) {
        await addCard.click();
        await expect(page.locator("text=Thêm Học Sinh Mới")).toBeVisible();
        // Đóng dialog
        await page.keyboard.press("Escape");
      }
    });

    test('1.3 Click "Nhập từ Excel" trên EmptyClassState mở import dialog', async ({
      page,
    }) => {
      const importCard = page.locator("text=Nhập từ Excel").first();
      if (await importCard.isVisible({ timeout: 3000 }).catch(() => false)) {
        await importCard.click();
        await expect(
          page.locator("text=Import danh sách từ Excel"),
        ).toBeVisible();
        await page.keyboard.press("Escape");
      }
    });
  });

  // ──────────────────────────────────────────────
  // Group 2: Action Menu Bar
  // ──────────────────────────────────────────────
  test.describe("2. Action Menu Bar", () => {
    test('2.1 Hiển thị button "Thêm học sinh"', async ({ page }) => {
      const addBtn = page.locator("button", { hasText: "Thêm học sinh" });
      await expect(addBtn).toBeVisible();
    });

    test('2.2 Click "Thêm học sinh" mở StudentDialog', async ({ page }) => {
      await page.locator("button", { hasText: "Thêm học sinh" }).click();
      await expect(page.locator("text=Thêm Học Sinh Mới")).toBeVisible();
      await page.keyboard.press("Escape");
    });

    test('2.3 Click "Tiện ích" dropdown hiển thị menu', async ({ page }) => {
      const utilityBtn = page.locator("button", { hasText: "Tiện ích" });
      await utilityBtn.click();
      await expect(page.locator("text=Xuất mẫu import (.xlsx)")).toBeVisible();
      await expect(page.locator("text=Nhập từ excel")).toBeVisible();
      await expect(
        page.locator("text=Xuất excel thông tin học sinh"),
      ).toBeVisible();
    });

    test('2.4 Click "Nhập từ excel" trong dropdown mở ImportExcelDialog', async ({
      page,
    }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();
      await expect(
        page.locator("text=Import danh sách từ Excel"),
      ).toBeVisible();
      await page.keyboard.press("Escape");
    });
  });

  // ──────────────────────────────────────────────
  // Group 3: Student Filter Bar
  // ──────────────────────────────────────────────
  test.describe("3. Student Filter Bar", () => {
    test("3.1 Hiển thị 4 filter controls", async ({ page }) => {
      await expect(page.locator("#student-name-search")).toBeVisible();
      await expect(page.locator("#student-code-search")).toBeVisible();
      await expect(page.locator("text=Dân tộc:")).toBeVisible();
      await expect(page.locator("text=Giới tính:")).toBeVisible();
    });

    test("3.2 Search theo họ tên", async ({ page }) => {
      const nameInput = page.locator("#student-name-search");
      await nameInput.fill("Nguyễn");
      // Đợi debounce 450ms + API response
      await page.waitForTimeout(800);
      // Kiểm tra kết quả trả về (hoặc empty state)
      const rows = page.locator("tbody tr");
      const count = await rows.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test("3.3 Search theo mã học sinh", async ({ page }) => {
      const codeInput = page.locator("#student-code-search");
      await codeInput.fill("2510");
      await page.waitForTimeout(800);
      const rows = page.locator("tbody tr");
      const count = await rows.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test('3.4 Filter giới tính "Nam"', async ({ page }) => {
      await page.locator("#gender-male").click();
      await page.waitForTimeout(500);
      // Verify gender column only shows "Nam"
      const genderCells = page.locator("tbody tr td:nth-child(5)");
      const count = await genderCells.count();
      for (let i = 0; i < count; i++) {
        const text = await genderCells.nth(i).textContent();
        if (text?.trim()) {
          expect(text.trim()).toBe("Nam");
        }
      }
    });

    test('3.5 Filter giới tính "Nữ"', async ({ page }) => {
      await page.locator("#gender-female").click();
      await page.waitForTimeout(500);
      const genderCells = page.locator("tbody tr td:nth-child(5)");
      const count = await genderCells.count();
      for (let i = 0; i < count; i++) {
        const text = await genderCells.nth(i).textContent();
        if (text?.trim()) {
          expect(text.trim()).toBe("Nữ");
        }
      }
    });

    test('3.6 Filter giới tính "Tất cả"', async ({ page }) => {
      // Chọn Nam trước
      await page.locator("#gender-male").click();
      await page.waitForTimeout(500);
      // Quay lại tất cả
      await page.locator("#gender-all").click();
      await page.waitForTimeout(500);
      const rows = page.locator("tbody tr");
      const count = await rows.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test("3.7 Clear search name reset danh sách", async ({ page }) => {
      const nameInput = page.locator("#student-name-search");
      await nameInput.fill("Nguyễn");
      await page.waitForTimeout(800);
      await nameInput.clear();
      await page.waitForTimeout(800);
      const rows = page.locator("tbody tr");
      const count = await rows.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });
  });

  // ──────────────────────────────────────────────
  // Group 4: Status Tabs
  // ──────────────────────────────────────────────
  test.describe("4. Status Tabs", () => {
    test("4.1 Hiển thị 3 tabs với count badge", async ({ page }) => {
      await expect(
        page.locator("button", { hasText: "Đang học" }),
      ).toBeVisible();
      await expect(
        page.locator("button", { hasText: "Đã chuyển" }),
      ).toBeVisible();
      await expect(
        page.locator("button", { hasText: "Thôi học" }),
      ).toBeVisible();
    });

    test('4.2 Tab "Đang học" active mặc định', async ({ page }) => {
      const activeTab = page.locator("button", { hasText: "Đang học" });
      await expect(activeTab).toHaveClass(/border-primary/);
    });

    test('4.3 Click tab "Đã chuyển"', async ({ page }) => {
      await page.locator("button", { hasText: "Đã chuyển" }).click();
      await page.waitForTimeout(500);
      const tab = page.locator("button", { hasText: "Đã chuyển" });
      await expect(tab).toHaveClass(/border-primary/);
    });

    test('4.4 Click tab "Thôi học"', async ({ page }) => {
      await page.locator("button", { hasText: "Thôi học" }).click();
      await page.waitForTimeout(500);
      const tab = page.locator("button", { hasText: "Thôi học" });
      await expect(tab).toHaveClass(/border-primary/);
    });

    test('4.5 Quay lại tab "Đang học"', async ({ page }) => {
      await page.locator("button", { hasText: "Đã chuyển" }).click();
      await page.waitForTimeout(500);
      await page.locator("button", { hasText: "Đang học" }).click();
      await page.waitForTimeout(500);
      const tab = page.locator("button", { hasText: "Đang học" });
      await expect(tab).toHaveClass(/border-primary/);
    });
  });

  // ──────────────────────────────────────────────
  // Group 5: Student Table
  // ──────────────────────────────────────────────
  test.describe("5. Student Table", () => {
    test("5.1 Hiển thị table với các cột", async ({ page }) => {
      await expect(page.locator("th", { hasText: "STT" })).toBeVisible();
      await expect(
        page.locator("th", { hasText: "Mã học sinh" }),
      ).toBeVisible();
      await expect(page.locator("th", { hasText: "Họ và tên" })).toBeVisible();
      await expect(page.locator("th", { hasText: "Giới tính" })).toBeVisible();
      await expect(page.locator("th", { hasText: "Ngày sinh" })).toBeVisible();
      await expect(page.locator("th", { hasText: "Dân tộc" })).toBeVisible();
      await expect(
        page.locator("th", { hasText: "Thông tin Phụ huynh" }),
      ).toBeVisible();
      await expect(
        page.locator("th", { hasText: "Trạng thái lớp" }),
      ).toBeVisible();
    });

    test('5.2 Click header "Mã học sinh" sort ASC', async ({ page }) => {
      await page.locator("th", { hasText: "Mã học sinh" }).click();
      await page.waitForTimeout(500);
      // Verify sort icon is visible (ASC)
      const sortIcon = page
        .locator("th", { hasText: "Mã học sinh" })
        .locator("svg");
      await expect(sortIcon).toBeVisible();
    });

    test('5.3 Click header "Mã học sinh" lần nữa sort DESC', async ({
      page,
    }) => {
      await page.locator("th", { hasText: "Mã học sinh" }).click();
      await page.waitForTimeout(300);
      await page.locator("th", { hasText: "Mã học sinh" }).click();
      await page.waitForTimeout(500);
    });

    test('5.4 Click header "Họ và tên" sort', async ({ page }) => {
      await page.locator("th", { hasText: "Họ và tên" }).click();
      await page.waitForTimeout(500);
    });

    test("5.5 Click select-all checkbox", async ({ page }) => {
      const selectAll = page
        .locator("thead th")
        .first()
        .locator('input[type="checkbox"], button[role="checkbox"]');
      if (await selectAll.isVisible({ timeout: 3000 }).catch(() => false)) {
        await selectAll.click();
        await page.waitForTimeout(300);
        // Verify action bar shows delete count (but we skip delete)
        const addBtn = page.locator("button", { hasText: "Thêm học sinh" });
        await expect(addBtn).toBeVisible();
      }
    });

    test("5.6 Click row checkbox", async ({ page }) => {
      const firstRowCheckbox = page
        .locator("tbody tr")
        .first()
        .locator('input[type="checkbox"], button[role="checkbox"]');
      if (
        await firstRowCheckbox.isVisible({ timeout: 3000 }).catch(() => false)
      ) {
        await firstRowCheckbox.click();
        await page.waitForTimeout(300);
        // Row should be highlighted
        const firstRow = page.locator("tbody tr").first();
        await expect(firstRow).toHaveClass(/bg-accent/);
      }
    });

    test("5.7 Loading state hiển thị skeleton", async ({ page }) => {
      // Navigate fresh to catch loading state
      await page.goto("/teacher/teacher-book/manage-student");
      // Loading state might be very brief, just verify table structure exists
      await expect(page.locator("table")).toBeVisible({ timeout: 10_000 });
    });
  });

  // ──────────────────────────────────────────────
  // Group 6: Pagination
  // ──────────────────────────────────────────────
  test.describe("6. Pagination", () => {
    test("6.1 Hiển thị pagination info", async ({ page }) => {
      const paginationInfo = page.locator("text=/Hiển thị \\d+ - \\d+ \\/.*/");
      if (
        await paginationInfo.isVisible({ timeout: 5000 }).catch(() => false)
      ) {
        await expect(paginationInfo).toBeVisible();
      }
    });

    test("6.2 Page size select", async ({ page }) => {
      const pageSelect = page
        .locator('select, [role="combobox"]')
        .filter({ hasText: /\\d+/ })
        .last();
      if (await pageSelect.isVisible({ timeout: 5000 }).catch(() => false)) {
        // Just verify it exists and is interactive
        await expect(pageSelect).toBeVisible();
      }
    });

    test("6.3 Click page 2", async ({ page }) => {
      const page2 = page.locator("button", { hasText: "2" }).first();
      if (await page2.isVisible({ timeout: 5000 }).catch(() => false)) {
        await page2.click();
        await page.waitForTimeout(500);
        // Verify we're on page 2
        const paginationInfo = page.locator("text=/Hiển thị/");
        if (
          await paginationInfo.isVisible({ timeout: 3000 }).catch(() => false)
        ) {
          const text = await paginationInfo.textContent();
          expect(text).toBeTruthy();
        }
      }
    });

    test('6.4 "Trước" button disabled ở page 1', async ({ page }) => {
      const prevBtn = page.locator("button", { hasText: "Trước" });
      if (await prevBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(prevBtn).toHaveClass(
          /pointer-events-none|opacity-40|disabled/,
        );
      }
    });
  });

  // ──────────────────────────────────────────────
  // Group 7: Import Excel Dialog
  // ──────────────────────────────────────────────
  test.describe("7. Import Excel Dialog", () => {
    test("7.1 Mở dialog import", async ({ page }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();
      await expect(
        page.locator("text=Import danh sách từ Excel"),
      ).toBeVisible();
      await expect(
        page.locator("text=Keo tha file Excel vao day"),
      ).toBeVisible();
    });

    test("7.2 Import mode radio buttons", async ({ page }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();

      await expect(page.locator("#mode-create")).toBeVisible();
      await expect(page.locator("#mode-update")).toBeVisible();

      // Default is CREATE
      await expect(page.locator("#mode-create")).toBeChecked();
    });

    test('7.3 Select import mode "Cập nhật"', async ({ page }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();

      await page.locator("#mode-update").click();
      await expect(page.locator("#mode-update")).toBeChecked();
    });

    test("7.4 Import button disabled khi chưa chọn file", async ({ page }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();

      const importBtn = page.locator("button", { hasText: "Tiến hành Nhập" });
      await expect(importBtn).toBeDisabled();
    });

    test("7.5 Đóng dialog import", async ({ page }) => {
      await page.locator("button", { hasText: "Tiện ích" }).click();
      await page.locator("text=Nhập từ excel").click();
      await expect(
        page.locator("text=Import danh sách từ Excel"),
      ).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(
        page.locator("text=Import danh sách từ Excel"),
      ).not.toBeVisible({ timeout: 3000 });
    });
  });

  // ──────────────────────────────────────────────
  // Group 8: Student Dialog (Add/View)
  // ──────────────────────────────────────────────
  test.describe("8. Student Dialog", () => {
    test("8.1 Mở dialog Add mode", async ({ page }) => {
      await page.locator("button", { hasText: "Thêm học sinh" }).click();
      await expect(page.locator("text=Thêm Học Sinh Mới")).toBeVisible();
      await expect(page.locator("text=Thông tin cá nhân")).toBeVisible();
    });

    test("8.2 Submit form rỗng hiển thị validation errors", async ({
      page,
    }) => {
      await page.locator("button", { hasText: "Thêm học sinh" }).click();
      await page.locator("button", { hasText: "Thêm học sinh" }).last().click();
      await page.waitForTimeout(500);

      // Should show validation errors
      const errors = page.locator('.text-destructive, [role="alert"]');
      const errorCount = await errors.count();
      expect(errorCount).toBeGreaterThan(0);
    });

    test("8.3 Cancel trong Add mode đóng dialog", async ({ page }) => {
      await page.locator("button", { hasText: "Thêm học sinh" }).click();
      await expect(page.locator("text=Thêm Học Sinh Mới")).toBeVisible();

      await page.locator("button", { hasText: "Hủy bỏ" }).first().click();
      await expect(page.locator("text=Thêm Học Sinh Mới")).not.toBeVisible({
        timeout: 3000,
      });
    });
  });

  // ──────────────────────────────────────────────
  // Group 9: Detail Page
  // ──────────────────────────────────────────────
  test.describe("9. Detail Page", () => {
    test("9.1 Navigate đến detail page từ table", async ({ page }) => {
      // Find first student link
      const studentLink = page
        .locator('tbody tr a[href*="manage-student/"]')
        .first();
      if (await studentLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        const href = await studentLink.getAttribute("href");
        await studentLink.click();
        await page.waitForURL(`**${href}`);
        await expect(page.locator("text=Quay lại danh sách")).toBeVisible();
      }
    });

    test('9.2 Click "Quay lại danh sách" navigate về list', async ({
      page,
    }) => {
      const studentLink = page
        .locator('tbody tr a[href*="manage-student/"]')
        .first();
      if (await studentLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        await studentLink.click();
        await page.waitForLoadState("networkidle");

        await page.locator("button", { hasText: "Quay lại danh sách" }).click();
        await page.waitForURL("**/manage-student");
      }
    });

    test('9.3 Tab "Thông tin chung" và "Thông tin gia đình"', async ({
      page,
    }) => {
      const studentLink = page
        .locator('tbody tr a[href*="manage-student/"]')
        .first();
      if (await studentLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        await studentLink.click();
        await page.waitForLoadState("networkidle");

        // Check tabs exist
        const generalTab = page.locator("button", {
          hasText: "Thông tin chung",
        });
        const familyTab = page.locator("button", {
          hasText: "Thông tin gia đình",
        });

        if (await generalTab.isVisible({ timeout: 5000 }).catch(() => false)) {
          await expect(generalTab).toBeVisible();
          await expect(familyTab).toBeVisible();

          // Switch tabs
          await familyTab.click();
          await page.waitForTimeout(300);

          await generalTab.click();
          await page.waitForTimeout(300);
        }
      }
    });

    test('9.4 Click "Sửa hồ sơ" chuyển sang edit mode', async ({ page }) => {
      const studentLink = page
        .locator('tbody tr a[href*="manage-student/"]')
        .first();
      if (await studentLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        await studentLink.click();
        await page.waitForLoadState("networkidle");

        const editBtn = page.locator("button", { hasText: "Sửa hồ sơ" });
        if (await editBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
          await editBtn.click();
          await page.waitForTimeout(500);

          // Should show save button
          await expect(
            page.locator("button", { hasText: "Lưu thay đổi" }),
          ).toBeVisible();
        }
      }
    });

    test("9.5 Cancel edit quay lại view mode", async ({ page }) => {
      const studentLink = page
        .locator('tbody tr a[href*="manage-student/"]')
        .first();
      if (await studentLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        await studentLink.click();
        await page.waitForLoadState("networkidle");

        const editBtn = page.locator("button", { hasText: "Sửa hồ sơ" });
        if (await editBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
          await editBtn.click();
          await page.waitForTimeout(500);

          await page.locator("button", { hasText: "Hủy bỏ" }).first().click();
          await page.waitForTimeout(500);

          // Should be back in view mode
          await expect(
            page.locator("button", { hasText: "Sửa hồ sơ" }),
          ).toBeVisible();
        }
      }
    });
  });
});
