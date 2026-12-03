import { test, expect } from "@playwright/test";
import {
  handleDialogs,
  list,
  loginAs,
  makeToken,
  mockApi,
  reply,
  waitForCall,
} from "./helpers";

test.describe("登入", () => {
  test("未登入會被導到登入頁", async ({ page }) => {
    await page.goto("/accounts");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "DST System" })
    ).toBeVisible();
  });

  test("登入成功送出帳密並導到系列頁", async ({ page }) => {
    const calls = await mockApi(page, {
      "POST /login": {
        code: 200,
        msg: "ok",
        data: { accessToken: makeToken() },
      },
      "GET /series": list([]),
    });
    await page.goto("/login");
    await page.getByLabel("使用者名稱").fill("admin");
    await page.getByLabel("密碼").fill("secret");
    await page.getByRole("button", { name: "登入" }).click();

    const login = await waitForCall(calls, "POST", "/login");
    expect(login.body).toEqual({ username: "admin", password: "secret" });
    await expect(page).toHaveURL(/\/series$/);
  });

  test("登入失敗顯示後端訊息", async ({ page }) => {
    await mockApi(page, {
      "POST /login": reply(401, { code: 401, msg: "帳號或密碼錯誤" }),
    });
    const dialogs = handleDialogs(page);
    await page.goto("/login");
    await page.getByLabel("使用者名稱").fill("admin");
    await page.getByLabel("密碼").fill("bad");
    await page.getByRole("button", { name: "登入" }).click();
    await expect.poll(() => dialogs).toContain("登入失敗: 帳號或密碼錯誤");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("版面", () => {
  test("導覽列依權限顯示選單", async ({ page }) => {
    await loginAs(page, ["user.read", "log.read"]);
    await mockApi(page, {
      "GET /user": list([]),
      "GET /log": list([]),
    });
    await page.goto("/");
    await expect(page.getByText("Home")).toBeVisible();

    await expect(page.getByRole("button", { name: "角色" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "產品" })).toHaveCount(0);

    await page.getByRole("button", { name: "人員" }).click();
    await expect(page.getByRole("link", { name: "新增" })).toHaveCount(0);
    await page.getByRole("link", { name: "查詢" }).click();
    await expect(page).toHaveURL(/\/accounts$/);

    await page.getByRole("link", { name: "操作記錄" }).click();
    await expect(page).toHaveURL(/\/activity-log$/);
  });

  test("麵包屑顯示路徑且可點擊返回", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, { "GET /role": list([]), "GET /user": list([]) });
    await page.goto("/accounts/create");
    const crumbs = page.getByRole("navigation", { name: "breadcrumb" });
    await expect(crumbs).toContainText("首頁");
    await expect(crumbs).toContainText("帳號");
    await expect(crumbs).toContainText("新增");
    await crumbs.getByText("帳號").click();
    await expect(page).toHaveURL(/\/accounts$/);
  });

  test("深色模式切換並記住", async ({ page }) => {
    await loginAs(page);
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "切換深色模式" });
    await toggle.click();
    expect(await page.evaluate(() => localStorage.getItem("colorMode"))).toBe(
      "dark"
    );
    await page.reload();
    expect(await page.evaluate(() => localStorage.getItem("colorMode"))).toBe(
      "dark"
    );
    await toggle.click();
    expect(await page.evaluate(() => localStorage.getItem("colorMode"))).toBe(
      "light"
    );
  });

  test("登出清除 token 並回登入頁", async ({ page }) => {
    await loginAs(page);
    await page.goto("/");
    await page.getByRole("button", { name: "登出" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken"))
    ).toBeNull();
  });

  test("未知路徑顯示 404", async ({ page }) => {
    await loginAs(page);
    await page.goto("/no-such-page");
    await expect(page.getByText("404", { exact: true }).last()).toBeVisible();
  });
});
