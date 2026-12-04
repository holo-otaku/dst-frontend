import { test, expect } from "@playwright/test";
import {
  ALL_PERMISSIONS,
  handleDialogs,
  list,
  loginAs,
  mockApi,
  waitForCall,
} from "./helpers";

const roles = list([
  { id: 1, name: "admin", permissions: [] },
  { id: 2, name: "viewer", permissions: [] },
]);

const users = (page = 1) =>
  list(
    [
      {
        id: page * 10 + 1,
        role: "admin",
        userName: `alice-p${page}`,
        isDisabled: false,
      },
      {
        id: page * 10 + 2,
        role: "viewer",
        userName: `bob-p${page}`,
        isDisabled: true,
      },
    ],
    25
  );

test.describe("帳號", () => {
  test("列表、分頁、停用與啟用", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /user": (c) => users(Number(c.query.page ?? 1)),
      "PATCH /user/11": { code: 200 },
      "PATCH /user/12": { code: 200 },
    });
    const dialogs = handleDialogs(page);
    await page.goto("/accounts");

    const row = page.getByRole("row", { name: /alice-p1/ });
    await expect(row).toContainText("admin");
    await expect(row).toContainText("11");

    await row.getByRole("button", { name: "停用" }).click();
    expect(dialogs).toContain("確定要停用此帳號嗎？");
    const disable = await waitForCall(calls, "PATCH", "/user/11");
    expect(disable.body).toEqual({ isDisabled: true });

    await page
      .getByRole("row", { name: /bob-p1/ })
      .getByRole("button", { name: "啟用" })
      .click();
    const enable = await waitForCall(calls, "PATCH", "/user/12");
    expect(enable.body).toEqual({ isDisabled: false });

    // 25 筆、每頁 10 → 3 頁
    await page.getByRole("button", { name: "3", exact: true }).click();
    await waitForCall(calls, "GET", "/user", (c) => c.query.page === "3");
    await expect(page.getByRole("row", { name: /alice-p3/ })).toBeVisible();
    await page.getByRole("button", { name: "First" }).click();
    await expect(page.getByRole("row", { name: /alice-p1/ })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("row", { name: /alice-p2/ })).toBeVisible();
    await page.getByRole("button", { name: "Last" }).click();
    await expect(page.getByRole("row", { name: /alice-p3/ })).toBeVisible();
    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByRole("row", { name: /alice-p2/ })).toBeVisible();
  });

  test("取消確認不會送出停用", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, { "GET /user": users() });
    handleDialogs(page, false);
    await page.goto("/accounts");
    await page
      .getByRole("row", { name: /alice-p1/ })
      .getByRole("button", { name: "停用" })
      .click();
    await page.waitForTimeout(200);
    expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(0);
  });

  test("沒有編輯/刪除權限時按鈕停用", async ({ page }) => {
    await loginAs(page, ["user.read"]);
    await mockApi(page, { "GET /user": users() });
    await page.goto("/accounts");
    const row = page.getByRole("row", { name: /alice-p1/ });
    await expect(row.getByRole("button", { name: "停用" })).toBeDisabled();
    await expect(row.getByRole("button", { name: "編輯" })).toBeDisabled();
  });

  test("雙擊列進入編輯", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      "GET /user": users(),
      "GET /user/11": {
        code: 200,
        data: { userName: "alice-p1", roleId: 1, role: "admin" },
      },
      "GET /role": roles,
    });
    await page.goto("/accounts");
    await page.getByRole("row", { name: /alice-p1/ }).dblclick();
    await expect(page).toHaveURL(/\/accounts\/11\/edit$/);
  });

  test("新增帳號：必填齊全才可送出", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /role": roles,
      "POST /user": { code: 200, msg: "ok" },
      "GET /user": users(),
    });
    await page.goto("/accounts/create");
    const submit = page.getByRole("button", { name: "新增" });
    await expect(submit).toBeDisabled();

    await page.getByLabel("名稱").fill("carol");
    await page.getByLabel("密碼").fill("pw");
    await expect(submit).toBeDisabled();
    await page.getByLabel("角色").selectOption({ label: "viewer" });
    await expect(submit).toBeEnabled();
    await submit.click();

    const create = await waitForCall(calls, "POST", "/user");
    expect(create.body).toEqual({
      username: "carol",
      password: "pw",
      roleId: "2",
    });
    await expect(page).toHaveURL(/\/accounts$/);
  });

  test("新增帳號：取消返回列表", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, { "GET /role": roles, "GET /user": users() });
    await page.goto("/accounts/create");
    await page.getByRole("button", { name: "取消" }).click();
    await expect(page).toHaveURL(/\/accounts$/);
  });

  test("編輯帳號：帶入現值並送出修改", async ({ page }) => {
    await loginAs(page, ALL_PERMISSIONS);
    const calls = await mockApi(page, {
      "GET /user/11": {
        code: 200,
        data: { userName: "alice", roleId: 1, role: "admin" },
      },
      "GET /role": roles,
      "PATCH /user/11": { code: 200, data: {} },
      "GET /user": users(),
    });
    await page.goto("/accounts/11/edit");
    await expect(page.getByLabel("名稱")).toHaveValue("alice");
    await expect(page.getByLabel("角色")).toHaveValue("1");

    await page.getByLabel("名稱").fill("alice2");
    await page.getByLabel("角色").selectOption("2");
    await page.getByRole("button", { name: "更新" }).click();
    const patch = await waitForCall(calls, "PATCH", "/user/11");
    expect(patch.body).toEqual({
      username: "alice2",
      password: "",
      roleId: "2",
    });
    await expect(page).toHaveURL(/\/accounts$/);
  });
});
