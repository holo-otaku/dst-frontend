import { test, expect, Page } from "@playwright/test";
import {
  ALL_PERMISSIONS,
  ApiCall,
  handleDialogs,
  list,
  loginAs,
  mockApi,
  reply,
  waitForCall,
} from "./helpers";

const f = (id: number, name: string, dataType: string, extra = {}) => ({
  id,
  name,
  dataType,
  sequence: id,
  isFiltered: true,
  isRequired: false,
  isErp: false,
  searchErp: false,
  isLimitField: false,
  ...extra,
});

const fields = [
  f(10, "DST料號", "string", { isRequired: true }),
  f(11, "長度", "number"),
  f(12, "防水", "boolean"),
  f(13, "上市日", "datetime"),
  f(14, "圖片", "picture", { isFiltered: false }),
  f(15, "機密", "string", { isFiltered: false, isLimitField: true }),
];

const series = list([
  {
    id: 1,
    name: "連接器",
    createdBy: "admin",
    createdAt: "2026-01-01",
    fields,
  },
  {
    id: 2,
    name: "線材",
    createdBy: "admin",
    createdAt: "2026-01-01",
    fields: [f(20, "線徑", "number")],
  },
]);

const seriesDetail = {
  code: 200,
  data: {
    id: 1,
    name: "連接器",
    fields: fields.map((x) => ({
      ...x,
      values: x.id === 10 ? ["DST-001", "DST-002"] : [],
    })),
  },
};

const attr = (
  fieldId: number,
  fieldName: string,
  dataType: string,
  value: unknown
) => ({
  fieldId,
  fieldName,
  dataType,
  value,
});

const product = (itemId: number, extra = {}) => ({
  itemId,
  seriesId: 1,
  seriesName: "連接器",
  attributes: [
    attr(10, "DST料號", "string", `DST-00${itemId}`),
    attr(11, "長度", "number", "17.70"),
    attr(12, "防水", "boolean", true),
    attr(13, "上市日", "datetime", "2026/01/15"),
  ],
  erp: [{ key: "庫存", value: "42" }],
  hasArchive: false,
  isDeleted: false,
  ...extra,
});

const searchCalls = (calls: ApiCall[]) =>
  calls.filter((c) => c.method === "POST" && c.path === "/product/search");

const lastSearch = async (calls: ApiCall[], afterCount: number) => {
  await expect
    .poll(() => searchCalls(calls).length)
    .toBeGreaterThan(afterCount);
  return searchCalls(calls).at(-1)!;
};

const openSearch = async (page: Page, routes: Record<string, unknown> = {}) => {
  const calls = await mockApi(page, {
    "GET /series": series,
    "POST /product/search": list([product(1), product(2)], 2),
    "GET /field/search": list(["x"]),
    ...routes,
  });
  await page.goto("/products");
  await expect(page.getByText("DST-001")).toBeVisible();
  return calls;
};

test.describe("產品查詢", () => {
  test("預設搜尋第一個系列、含封存刪除，並顯示資料與 ERP 欄", async ({
    page,
  }) => {
    await loginAs(page);
    const calls = await openSearch(page);
    const first = searchCalls(calls)[0];
    expect(first.body).toEqual({
      seriesId: 1,
      filters: [],
      isDeleted: 2,
      isArchived: 2,
    });
    expect(first.query).toMatchObject({ page: "1", limit: "25" });
    await expect(page.getByText("DST-002")).toBeVisible();
    await expect(
      page.getByRole("columnheader", { name: "庫存" })
    ).toBeVisible();
    await expect(
      page.locator(".ag-cell", { hasText: /^是$/ }).first()
    ).toBeVisible();
  });

  test("各種篩選條件送出正確的 filters", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page);
    await page.getByText("更多選項").click();

    await page.getByLabel("DST料號").fill("ABC");
    await page.getByLabel("長度 條件").selectOption(">=");
    await page.getByLabel("長度", { exact: true }).fill("5");
    await page.getByLabel("防水").selectOption("是");
    await page.getByLabel("上市日 條件").selectOption("<=");
    await page.getByLabel("上市日", { exact: true }).fill("2026-02-01");

    const n = searchCalls(calls).length;
    await page.getByRole("button", { name: "搜尋" }).click();
    const search = await lastSearch(calls, n);
    expect(search.body).toEqual({
      seriesId: 1,
      filters: [
        { fieldId: 10, value: "ABC" },
        { fieldId: 11, value: 5, operation: "greater" },
        { fieldId: 12, value: true },
        { fieldId: 13, value: "2026-02-01", operation: "less" },
      ],
      isDeleted: 2,
      isArchived: 2,
    });
  });

  test("數字範圍搜尋拆成 >= 與 <=", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page);
    await page.getByText("更多選項").click();
    await page.getByLabel("長度 條件").selectOption("~");
    await page.getByLabel("長度 最小值").fill("1");
    await page.getByLabel("長度", { exact: true }).fill("9");
    const n = searchCalls(calls).length;
    await page.getByRole("button", { name: "搜尋" }).click();
    const search = await lastSearch(calls, n);
    expect((search.body as { filters: unknown[] }).filters).toEqual([
      { fieldId: 11, value: 1, operation: "greater" },
      { fieldId: 11, value: 9, operation: "less" },
    ]);
  });

  test("常用欄位不收在更多選項裡", async ({ page }) => {
    await loginAs(page);
    await page.addInitScript(() =>
      localStorage.setItem(
        "FAVORITE_FILTER_FIELD",
        JSON.stringify({ 1: [{ id: 10, lastUsed: 1 }] })
      )
    );
    await openSearch(page);
    await expect(page.getByLabel("DST料號")).toBeVisible();
    await expect(page.getByLabel("長度", { exact: true })).toBeHidden();
    await page.getByText("更多選項").click();
    await expect(page.getByLabel("長度", { exact: true })).toBeVisible();
  });

  test("字串欄位聚焦時載入自動完成", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page);
    await page.getByText("更多選項").click();
    await page.getByLabel("DST料號").focus();
    const ac = await waitForCall(calls, "GET", "/field/search");
    expect(ac.query.field_id).toBe("10");
  });

  test("狀態、每頁數量、系列切換與清空", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page);

    let n = searchCalls(calls).length;
    await page.getByLabel("狀態").selectOption("deleted");
    let s = await lastSearch(calls, n);
    expect(s.body).toEqual({ seriesId: 1, filters: [], isDeleted: true });

    n = searchCalls(calls).length;
    await page.getByLabel("狀態").selectOption("archived");
    s = await lastSearch(calls, n);
    expect(s.body).toEqual({ seriesId: 1, filters: [], isArchived: true });

    n = searchCalls(calls).length;
    await page.getByLabel("每頁數量").selectOption("50");
    s = await lastSearch(calls, n);
    expect(s.query.limit).toBe("50");

    n = searchCalls(calls).length;
    await page.getByRole("button", { name: "清空" }).click();
    s = await lastSearch(calls, n);
    expect(s.body).toEqual({ seriesId: 1, filters: [] });

    n = searchCalls(calls).length;
    await page.getByLabel("系列").selectOption({ label: "線材" });
    s = await lastSearch(calls, n);
    expect((s.body as { seriesId: number }).seriesId).toBe(2);
    expect(s.query.page).toBe("1");
  });

  test("網址帶 seriesId 會選定該系列", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "GET /series": series,
      "POST /product/search": list([product(1)], 1),
    });
    await page.goto("/products?seriesId=2");
    await expect(page.getByLabel("系列")).toHaveValue("2");
    await waitForCall(
      calls,
      "POST",
      "/product/search",
      (c) => (c.body as { seriesId: number }).seriesId === 2
    );
  });

  test("點欄位標題排序送 sort 參數", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page);
    const n = searchCalls(calls).length;
    await page
      .getByRole("columnheader", { name: "長度" })
      .getByText("長度")
      .click();
    const s = await lastSearch(calls, n);
    expect(s.query.sort).toBe("11,asc");
  });

  test("分頁", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page, {
      "POST /product/search": list([product(1)], 60),
    });
    const n = searchCalls(calls).length;
    await page.getByRole("button", { name: "2", exact: true }).click();
    const s = await lastSearch(calls, n);
    expect(s.query.page).toBe("2");
  });

  test("查無資料顯示提示", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      "GET /series": series,
      "POST /product/search": list([], 0),
    });
    await page.goto("/products");
    await expect(page.getByText("查不到任何符合條件的產品!")).toBeVisible();
  });

  test("匯出 Excel 下載檔案", async ({ page }) => {
    await loginAs(page);
    const calls = await openSearch(page, {
      "POST /product/export": reply(
        200,
        Buffer.from("xlsx"),
        "application/octet-stream"
      ),
    });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "匯出 Excel" }).click();
    expect((await download).suggestedFilename()).toMatch(
      /^products-\d{8}_\d{6}\.xlsx$/
    );
    const exp = await waitForCall(calls, "POST", "/product/export");
    expect(exp.body).toEqual({
      seriesId: 1,
      filters: [],
      isDeleted: 2,
      isArchived: 2,
    });
  });

  test("雙擊列進入編輯", async ({ page }) => {
    await loginAs(page);
    await openSearch(page, {
      "GET /product/2": { code: 200, data: product(2) },
    });
    await page.getByText("DST-002").dblclick();
    await expect(page).toHaveURL(/\/products\/2\/edit$/);
  });

  test("沒有寫入權限看不到批次選擇", async ({ page }) => {
    await loginAs(page, ["product.read"]);
    await openSearch(page);
    await expect(page.getByRole("button", { name: "批次選擇" })).toHaveCount(0);
  });

  const selectRow = (page: Page, index: number) =>
    page
      .locator(
        `.ag-pinned-left-cols-container .ag-row[row-index="${index}"] input[type="checkbox"]`
      )
      .check();

  for (const [label, method, path, body] of [
    ["複製", "POST", "/product/copy", { itemIds: [1] }],
    ["封存", "POST", "/archive", { itemIds: [1] }],
    ["刪除", "DELETE", "/product/delete", { itemId: [1] }],
  ] as const) {
    test(`批次${label}`, async ({ page }) => {
      await loginAs(page);
      const calls = await openSearch(page, {
        [`${method} ${path}`]: { code: 200, data: [] },
      });
      const dialogs = handleDialogs(page);
      await page.getByRole("button", { name: "批次選擇" }).click();

      await page.getByRole("button", { name: `${label} (0)` }).click();
      await expect.poll(() => dialogs).toContain("請先選擇項目");

      await selectRow(page, 0);
      const n = searchCalls(calls).length;
      await page.getByRole("button", { name: `${label} (1)` }).click();
      await expect.poll(() => dialogs).toContain(`確定要${label} 1 筆資料嗎？`);
      const call = await waitForCall(calls, method, path);
      expect(call.body).toEqual(body);
      // 完成後重新搜尋並離開批次模式
      await lastSearch(calls, n);
      await expect(
        page.getByRole("button", { name: "批次選擇" })
      ).toBeVisible();
    });
  }

  test("批次取消離開選擇模式", async ({ page }) => {
    await loginAs(page);
    await openSearch(page);
    await page.getByRole("button", { name: "批次選擇" }).click();
    await page.getByRole("button", { name: "取消" }).click();
    await expect(page.getByRole("button", { name: "批次選擇" })).toBeVisible();
  });
});

test.describe("產品新增", () => {
  const routes = {
    "GET /series": series,
    "GET /series/1": seriesDetail,
    "POST /product": { code: 200, data: [{ id: 99, seriesId: 1 }] },
    "POST /product/search": list([product(1)], 1),
    "GET /product/99": { code: 200, data: product(99) },
  };

  test("選系列後填表送出，成功後可返回列表", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, routes);
    await page.goto("/products/create");
    await expect(page.getByText("請選擇要將此產品新增到的系列")).toBeVisible();

    await page.getByLabel("系列").selectOption({ label: "連接器" });
    await waitForCall(calls, "GET", "/series/1");
    const table = page.getByRole("table");
    await expect(table).toContainText("字串");
    await expect(table).toContainText("布林值");
    await expect(table.getByLabel("機密")).toBeVisible();

    await table.getByLabel("DST料號").fill("DST-777");
    await table.getByLabel("長度").fill("12.50");
    await table.getByLabel("防水").check();
    await table.getByLabel("上市日").fill("2026-05-06");
    await page.getByRole("button", { name: "新增" }).click();

    const create = await waitForCall(calls, "POST", "/product");
    expect(create.body).toEqual([
      {
        seriesId: 1,
        attributes: [
          { fieldId: 10, value: "DST-777" },
          { fieldId: 11, value: "12.50" },
          { fieldId: 12, value: true },
          { fieldId: 13, value: "2026-05-06" },
        ],
      },
    ]);

    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("新增成功");
    await dialog.getByRole("button", { name: "返回列表" }).click();
    await expect(page).toHaveURL(/\/products\?seriesId=1$/);
  });

  test("成功後前往編輯", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, routes);
    await page.goto("/products/create");
    await page.getByLabel("系列").selectOption({ label: "連接器" });
    await page.getByRole("table").getByLabel("DST料號").fill("DST-777");
    await page.getByRole("button", { name: "新增" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "前往編輯" })
      .click();
    await expect(page).toHaveURL(/\/products\/99\/edit$/);
  });

  test("沒有限制欄位權限時不顯示限制欄位；失敗顯示訊息", async ({ page }) => {
    await loginAs(
      page,
      ALL_PERMISSIONS.filter((p) => p !== "limit-field.read")
    );
    await mockApi(page, {
      ...routes,
      "POST /product": reply(400, { code: 400, msg: "料號重複" }),
    });
    const dialogs = handleDialogs(page);
    await page.goto("/products/create");
    await page.getByLabel("系列").selectOption({ label: "連接器" });
    await expect(page.getByRole("table").getByLabel("DST料號")).toBeVisible();
    await expect(page.getByRole("table").getByLabel("機密")).toHaveCount(0);
    await page.getByRole("button", { name: "新增" }).click();
    await expect.poll(() => dialogs).toContain("料號重複");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("圖片上傳預覽與移除", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, routes);
    await page.goto("/products/create");
    await page.getByLabel("系列").selectOption({ label: "連接器" });
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );
    await page
      .getByLabel("圖片")
      .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
    await expect(page.getByAltText("Uploaded")).toBeVisible();
    await page.getByRole("button", { name: "移除" }).click();
    await expect(page.getByAltText("Uploaded")).toHaveCount(0);

    await page
      .getByLabel("圖片")
      .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
    await page.getByRole("table").getByLabel("DST料號").fill("D");
    await page.getByRole("button", { name: "新增" }).click();
    const create = await waitForCall(calls, "POST", "/product");
    const attrs = (
      create.body as { attributes: { fieldId: number; value: string }[] }[]
    )[0].attributes;
    expect(attrs.find((a) => a.fieldId === 14)?.value).toMatch(
      /^data:image\/png;base64,/
    );
  });

  test("取消返回列表", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, routes);
    await page.goto("/products/create");
    await page.getByRole("button", { name: "取消" }).click();
    await expect(page).toHaveURL(/\/products$/);
  });
});

test.describe("產品編輯", () => {
  const routesFor = (data: object) => ({
    "GET /series": series,
    "GET /series/1": seriesDetail,
    "GET /product/5": { code: 200, data },
    "PATCH /product/edit": { code: 200 },
    "POST /archive": { code: 200, data: { skipped: [] } },
    "DELETE /archive": { code: 200 },
    "POST /product/copy": { code: 200, data: [{ id: 77, seriesId: 1 }] },
    "GET /product/77": { code: 200, data: product(77) },
    "POST /product/search": list([product(1)], 1),
    "GET /image/3": reply(200, Buffer.from("img"), "image/png"),
  });

  test("帶入現值，只送出修改過的欄位", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, routesFor(product(5)));
    await page.goto("/products/5/edit");
    const table = page.getByRole("table");
    await expect(page.getByLabel("系列")).toContainText("連接器");
    await expect(table.getByLabel("DST料號")).toHaveValue("DST-005");
    await expect(table.getByLabel("長度")).toHaveValue("17.70");
    await expect(table.getByLabel("防水")).toBeChecked();
    await expect(table.getByLabel("上市日")).toHaveValue("2026-01-15");

    await table.getByLabel("長度").fill("18");
    await table.getByLabel("防水").uncheck();
    await page.getByRole("button", { name: "儲存" }).click();
    const patch = await waitForCall(calls, "PATCH", "/product/edit");
    expect(patch.body).toEqual([
      {
        itemId: 5,
        attributes: [
          { fieldId: 11, value: "18" },
          { fieldId: 12, value: false },
        ],
      },
    ]);
    await expect(page).toHaveURL(/\/products$/);
  });

  test("刪除與還原", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, routesFor(product(5)));
    const dialogs = handleDialogs(page);
    await page.goto("/products/5/edit");
    await page.getByRole("button", { name: "刪除" }).click();
    const patch = await waitForCall(calls, "PATCH", "/product/edit");
    expect(patch.body).toEqual([
      { itemId: 5, attributes: [], isDeleted: true },
    ]);
    await expect.poll(() => dialogs).toContain("商品已刪除");
    await expect(page).toHaveURL(/\/products$/);
  });

  test("已刪除的商品可還原", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(
      page,
      routesFor(product(5, { isDeleted: true }))
    );
    handleDialogs(page);
    await page.goto("/products/5/edit");
    await page.getByRole("button", { name: "還原" }).click();
    const patch = await waitForCall(calls, "PATCH", "/product/edit");
    expect(patch.body).toEqual([
      { itemId: 5, attributes: [], isDeleted: false },
    ]);
  });

  test("封存與取消封存", async ({ page }) => {
    await loginAs(page);
    let calls = await mockApi(page, routesFor(product(5)));
    handleDialogs(page);
    await page.goto("/products/5/edit");
    await page.getByRole("button", { name: "封存", exact: true }).click();
    const archive = await waitForCall(calls, "POST", "/archive");
    expect(archive.body).toEqual({ itemIds: [5] });
    await expect(page).toHaveURL(/\/products$/);

    await page.unrouteAll();
    calls = await mockApi(page, routesFor(product(5, { hasArchive: true })));
    await page.goto("/products/5/edit");
    await page.getByRole("button", { name: "取消封存" }).click();
    const unarchive = await waitForCall(calls, "DELETE", "/archive");
    expect(unarchive.body).toEqual({ itemIds: [5] });
  });

  test("複製後可前往新商品", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, routesFor(product(5)));
    const dialogs = handleDialogs(page);
    await page.goto("/products/5/edit");
    await page.getByRole("button", { name: "複製" }).click();
    const copy = await waitForCall(calls, "POST", "/product/copy");
    expect(copy.body).toEqual({ itemIds: [5] });
    await expect
      .poll(() => dialogs)
      .toContain("商品已複製，是否前往新商品頁面？");
    await expect(page).toHaveURL(/\/products\/77\/edit$/);
  });

  test("沒有權限時看不到封存/複製，刪除停用", async ({ page }) => {
    await loginAs(page, ["product.read", "product.edit"]);
    await mockApi(page, routesFor(product(5)));
    await page.goto("/products/5/edit");
    await expect(page.getByRole("table").getByLabel("DST料號")).toHaveValue(
      "DST-005"
    );
    await expect(page.getByRole("button", { name: "刪除" })).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "封存", exact: true })
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "複製" })).toHaveCount(0);
  });

  test("既有圖片會載入預覽", async ({ page }) => {
    await loginAs(page);
    const p = product(5);
    p.attributes.push(attr(14, "圖片", "picture", "/image/3"));
    const calls = await mockApi(page, routesFor(p));
    await page.goto("/products/5/edit");
    await waitForCall(calls, "GET", "/image/3");
    await expect(page.getByAltText("Uploaded")).toHaveAttribute(
      "src",
      /^blob:/
    );
  });
});

test.describe("產品刪除頁", () => {
  test("確定後刪除並回列表", async ({ page }) => {
    await loginAs(page);
    const calls = await mockApi(page, {
      "DELETE /product/delete": { code: 200 },
      "GET /series": series,
      "POST /product/search": list([product(1)], 1),
    });
    await page.goto("/products/5/delete");
    await expect(page.getByText("確定刪除此產品?")).toBeVisible();
    await page.getByRole("button", { name: "確定" }).click();
    const del = await waitForCall(calls, "DELETE", "/product/delete");
    expect(del.body).toEqual({ itemId: [5] });
    await expect(page).toHaveURL(/\/products$/);
  });
});
