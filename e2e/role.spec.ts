import { test, expect } from "@playwright/test";
import {
  handleDialogs,
  list,
  loginAs,
  mockApi,
  reply,
  waitForCall,
} from "./helpers";

const permissions = list([
  { id: 1, name: "user.read" },
  { id: 2, name: "user.create" },
  { id: 3, name: "role.read" },
]);

const roles = list(
  [
    { id: 1, name: "admin", permissions: [] },
    { id: 2, name: "viewer", permissions: [] },
  ],
  2
);

test.describe("角色", () => {
  test("列表與刪除", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /role": roles,
      "DELETE /role/2": { code: 200 },
    });
    const dialogs = handleDialogs(page);
    await page.goto("/roles");
    const row = page.getByRole("row", { name: /viewer/ });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "刪除" }).click();
    expect(dialogs).toContain("確定要刪除此角色嗎？");
    await waitForCall(calls, "DELETE", "/role/2");
    // 刪除後重新載入列表
    await expect
      .poll(
        () =>
          calls.filter((c) => c.method === "GET" && c.path === "/role").length
      )
      .toBe(2);
  });

  test("沒有權限時按鈕停用", async ({ page }) => {
    await loginAs(page, ["role.read"]);
    await mockApi(page, { "GET /role": roles });
    await page.goto("/roles");
    const row = page.getByRole("row", { name: /viewer/ });
    await expect(row.getByRole("button", { name: "刪除" })).toBeDisabled();
    await expect(row.getByRole("button", { name: "編輯" })).toBeDisabled();
  });

  test("新增角色：勾選類別會全選該類權限", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /permission": permissions,
      "POST /role": { code: 200 },
      "GET /role": roles,
    });
    await page.goto("/roles/create");
    const submit = page.getByRole("button", { name: "新增" });
    await expect(submit).toBeDisabled();

    await page.getByLabel("名稱").fill("editor");
    await expect(submit).toBeDisabled();

    await page.getByRole("checkbox", { name: "user", exact: true }).check();
    await expect(
      page.getByRole("checkbox", { name: "user.read" })
    ).toBeChecked();
    await expect(
      page.getByRole("checkbox", { name: "user.create" })
    ).toBeChecked();
    await page.getByRole("checkbox", { name: "role.read" }).check();
    await page.getByRole("checkbox", { name: "user.create" }).uncheck();
    await expect(
      page.getByRole("checkbox", { name: "user", exact: true })
    ).not.toBeChecked();

    await submit.click();
    const create = await waitForCall(calls, "POST", "/role");
    expect(create.body).toEqual({ roleName: "editor", permissionIds: [1, 3] });
    await expect(page).toHaveURL(/\/roles$/);
  });

  test("編輯角色：帶入現值並送出", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /permission": permissions,
      "GET /role/2": {
        code: 200,
        data: {
          id: 2,
          name: "viewer",
          permissions: [{ id: 1, name: "user.read" }],
        },
      },
      "PATCH /role/2": { code: 200 },
      "GET /role": roles,
    });
    await page.goto("/roles/2/edit");
    await expect(page.getByLabel("名稱")).toHaveValue("viewer");
    await expect(
      page.getByRole("checkbox", { name: "user.read" })
    ).toBeChecked();
    await expect(
      page.getByRole("checkbox", { name: "role.read" })
    ).not.toBeChecked();

    await page.getByRole("checkbox", { name: "role", exact: true }).check();
    await page.getByRole("button", { name: "更新" }).click();
    const patch = await waitForCall(calls, "PATCH", "/role/2");
    expect(patch.body).toEqual({ roleName: "viewer", permissionIds: [1, 3] });
    await expect(page).toHaveURL(/\/roles$/);
  });

  test("編輯失敗顯示訊息", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      "GET /permission": permissions,
      "GET /role/2": {
        code: 200,
        data: { id: 2, name: "viewer", permissions: [] },
      },
      "PATCH /role/2": reply(400, { code: 400, msg: "名稱重複" }),
    });
    const dialogs = handleDialogs(page);
    await page.goto("/roles/2/edit");
    await page.getByRole("checkbox", { name: "user.read" }).check();
    await page.getByRole("button", { name: "更新" }).click();
    await expect.poll(() => dialogs).toContain("名稱重複");
    await expect(page).toHaveURL(/\/roles\/2\/edit$/);
  });
});

test.describe("操作記錄", () => {
  test("顯示紀錄與分頁", async ({ page }) => {
    await loginAs(page);
    const log = (p: number) => ({
      id: p,
      url: `/product/${p}`,
      method: "PATCH",
      payload: { a: p },
      userId: 1,
      userName: "admin",
      status: p === 1 ? 403 : 200,
      ip: "10.0.0.1",
      userAgent: "UA-test",
      createdAt: "2026-12-01 10:00",
    });
    const calls = await mockApi(page, {
      "GET /log": (c) => list([log(Number(c.query.page ?? 1))], 60),
    });
    await page.goto("/activity-log");
    const row = page.getByRole("row", { name: /\/product\/1/ });
    await expect(row).toContainText("PATCH");
    await expect(row).toContainText('{"a":1}');
    await expect(row).toContainText("403");
    await expect(row.getByText("10.0.0.1")).toHaveAttribute("title", "UA-test");
    await waitForCall(calls, "GET", "/log", (c) => c.query.limit === "25");

    await page.getByRole("button", { name: "2", exact: true }).click();
    await expect(page.getByRole("row", { name: /\/product\/2/ })).toBeVisible();
  });
});
