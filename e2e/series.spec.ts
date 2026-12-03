import { test, expect } from "@playwright/test";
import {
  handleDialogs,
  list,
  loginAs,
  mockApi,
  reply,
  waitForCall,
} from "./helpers";

const seriesList = list(
  [
    {
      id: 1,
      name: "連接器",
      createdBy: "admin",
      createdAt: "2026-01-02T00:00:00",
    },
    { id: 2, name: "線材", createdBy: "bob", createdAt: "2026-03-04T00:00:00" },
  ],
  2
);

const field = (id: number, name: string, sequence: number, extra = {}) => ({
  id,
  name,
  sequence,
  dataType: "string",
  isFiltered: false,
  isRequired: false,
  isErp: false,
  searchErp: false,
  isLimitField: false,
  values: [],
  ...extra,
});

const detail = {
  code: 200,
  data: {
    id: 1,
    name: "連接器",
    createdBy: "admin",
    createdAt: "2026-01-02T00:00:00",
    fields: [
      field(10, "DST料號", 0, { isRequired: true }),
      field(11, "長度", 1, { dataType: "number" }),
      field(12, "ERP品名", 2, { isErp: true }),
    ],
  },
};

const fieldRow = (page: import("@playwright/test").Page, index: number) =>
  page.locator("tbody tr").nth(index);

test.describe("系列", () => {
  test("列表顯示並可刪除（需確認）", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /series": seriesList,
      "DELETE /series/2": { code: 200 },
    });
    await page.goto("/series");
    const row = page.getByRole("row", { name: /線材/ });
    await expect(row).toContainText("bob");
    await expect(row).toContainText("2026-03-04");

    // 取消不刪
    await row.getByRole("button", { name: "刪除" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("確定刪除此系列?");
    await dialog.getByRole("button", { name: "取消" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);

    await row.getByRole("button", { name: "刪除" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "確定" })
      .click();
    await waitForCall(calls, "DELETE", "/series/2");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("沒有權限時按鈕停用；雙擊進入編輯", async ({ page }) => {
    await loginAs(page, ["series.read"]);
    await mockApi(page, { "GET /series": seriesList, "GET /series/1": detail });
    await page.goto("/series");
    const row = page.getByRole("row", { name: /連接器/ });
    await expect(row.getByRole("button", { name: "刪除" })).toBeDisabled();
    await expect(row.getByRole("button", { name: "編輯" })).toBeDisabled();
    await row.dblclick();
    await expect(page).toHaveURL(/\/series\/1\/edit$/);
  });

  test("新增系列：預設欄位、新增/刪除/排序欄位與送出", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "POST /series": { code: 200 },
      "GET /series": seriesList,
    });
    await page.goto("/series/create");

    await expect(page.getByLabel("欄位名稱")).toHaveCount(2);
    await expect(page.getByLabel("欄位名稱").nth(0)).toHaveValue("DST料號");
    await expect(page.getByLabel("欄位名稱").nth(1)).toHaveValue("供應商料號");

    const submit = page.getByRole("button", { name: "完成" });
    await expect(submit).toBeDisabled();
    await page.getByLabel("系列").fill("新系列");
    await expect(submit).toBeEnabled();

    await page.getByRole("button", { name: "新增欄位" }).click();
    await expect(page.getByLabel("欄位名稱")).toHaveCount(3);
    // 新欄位名稱空白 → 不可送出
    await expect(submit).toBeDisabled();
    const third = fieldRow(page, 2);
    await third.getByLabel("欄位名稱").fill("顏色");
    await third.getByLabel("資料類型").selectOption("boolean");
    await third.getByLabel("篩選條件").check();
    await third.getByLabel("必填").check();

    // 上移到第 2 列
    await third.getByRole("button", { name: "上移" }).click();
    await expect(page.getByLabel("欄位名稱").nth(1)).toHaveValue("顏色");

    // 刪掉「供應商料號」（現在第 3 列）
    await fieldRow(page, 2).getByRole("button", { name: "刪除欄位" }).click();
    await expect(page.getByLabel("欄位名稱")).toHaveCount(2);

    await submit.click();
    const create = await waitForCall(calls, "POST", "/series");
    expect(create.body).toEqual({
      name: "新系列",
      fields: [
        {
          name: "DST料號",
          dataType: "string",
          isFiltered: 1,
          isRequired: 1,
          isErp: 0,
          isLimitField: 0,
        },
        {
          name: "顏色",
          dataType: "boolean",
          isFiltered: 1,
          isRequired: 1,
          isErp: 0,
          isLimitField: 0,
        },
      ],
    });
    await expect(page).toHaveURL(/\/series$/);
  });

  test("新增系列失敗顯示訊息", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      "POST /series": reply(400, { code: 400, msg: "名稱重複" }),
    });
    const dialogs = handleDialogs(page);
    await page.goto("/series/create");
    await page.getByLabel("系列").fill("連接器");
    await page.getByRole("button", { name: "完成" }).click();
    await expect.poll(() => dialogs).toContain("名稱重複");
  });

  test("編輯系列：未修改不可送出，送出新增/修改/刪除的欄位", async ({
    page,
  }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /series/1": detail,
      "PATCH /series/1": { code: 200 },
      "GET /series": seriesList,
    });
    await page.goto("/series/1/edit");
    await expect(page.getByLabel("系列")).toHaveValue("連接器");
    await expect(page.getByLabel("欄位名稱")).toHaveCount(3);

    const submit = page.getByRole("button", { name: "完成" });
    await expect(submit).toBeDisabled();

    // ERP 欄位只能改「限制讀取」
    const erp = fieldRow(page, 2);
    await expect(erp.getByLabel("欄位名稱")).toBeDisabled();
    await expect(erp.getByRole("button", { name: "刪除欄位" })).toBeDisabled();
    await expect(erp.getByLabel("限制讀取")).toBeEnabled();
    await erp.getByLabel("限制讀取").check();
    await expect(submit).toBeEnabled();

    await fieldRow(page, 1).getByLabel("欄位名稱").fill("長度(mm)");
    await fieldRow(page, 0).getByLabel("Erp欄位").check();
    await page.getByRole("button", { name: "新增欄位" }).click();
    await fieldRow(page, 3).getByLabel("欄位名稱").fill("備註");

    await submit.click();
    const patch = await waitForCall(calls, "PATCH", "/series/1");
    const body = patch.body as {
      name: string;
      create: { name: string; sequence: number }[];
      fields: {
        id: number;
        name: string;
        searchErp: boolean;
        isLimitField: boolean;
      }[];
      delete: number[];
    };
    expect(body.name).toBe("連接器");
    expect(body.delete).toEqual([]);
    expect(body.create).toHaveLength(1);
    expect(body.create[0]).toMatchObject({ name: "備註", sequence: 3 });
    expect(
      body.fields.map((f) => [f.id, f.name, f.searchErp, f.isLimitField])
    ).toEqual([
      [10, "DST料號", true, false],
      [11, "長度(mm)", false, false],
      [12, "ERP品名", false, true],
    ]);
    await expect(page).toHaveURL(/\/series$/);
  });

  test("編輯系列：刪除欄位會送出 delete", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /series/1": detail,
      "PATCH /series/1": { code: 200 },
      "GET /series": seriesList,
    });
    await page.goto("/series/1/edit");
    await fieldRow(page, 1).getByRole("button", { name: "刪除欄位" }).click();
    await page.getByRole("button", { name: "完成" }).click();
    const patch = await waitForCall(calls, "PATCH", "/series/1");
    expect((patch.body as { delete: number[] }).delete).toEqual([11]);
  });

  test("返回回到列表", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, { "GET /series": seriesList });
    await page.goto("/series/create");
    await page.getByRole("button", { name: "返回" }).click();
    await expect(page).toHaveURL(/\/series$/);
  });
});
