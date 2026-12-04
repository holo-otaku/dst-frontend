import { Page, expect } from "@playwright/test";

/**
 * E2E 測試共用工具。
 * 所有 API 都打到 /mock-api（見 playwright.config.ts），由 mockApi 依 "METHOD /path" 回應假資料，
 * 並記錄每個請求，讓測試斷言送出的 body / query。測試只看行為（文字、role、label、請求），
 * 不看 CSS class，所以 Bootstrap → Tailwind 前後都要通過。
 */

export const ALL_PERMISSIONS = [
  "user.read",
  "user.create",
  "user.edit",
  "user.delete",
  "role.read",
  "role.create",
  "role.edit",
  "role.delete",
  "series.read",
  "series.create",
  "series.edit",
  "series.delete",
  "product.read",
  "product.create",
  "product.edit",
  "product.delete",
  "archive.create",
  "limit-field.read",
  "log.read",
];

const b64 = (data: object) =>
  Buffer.from(JSON.stringify(data)).toString("base64");

export const makeToken = (permissions: string[] = ALL_PERMISSIONS) => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${b64({ alg: "HS256" })}.${b64({ sub: "1", exp, permissions })}.sig`;
};

/** 以指定權限登入（只在分頁第一次載入時寫入 token，登出後不會被補回）。 */
export const loginAs = async (page: Page, permissions = ALL_PERMISSIONS) => {
  const token = makeToken(permissions);
  await page.addInitScript((jwt) => {
    if (sessionStorage.getItem("e2e-seeded")) return;
    sessionStorage.setItem("e2e-seeded", "1");
    localStorage.setItem("accessToken", jwt);
    const [, payload] = jwt.split(".");
    localStorage.setItem(
      "accessTokenExpiration",
      String(JSON.parse(atob(payload)).exp)
    );
  }, token);
};

export interface ApiCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

export class Reply {
  constructor(
    public status: number,
    public body: unknown,
    public contentType = "application/json"
  ) {}
}

export const reply = (status: number, body: unknown, contentType?: string) =>
  new Reply(status, body, contentType);

type Handler = unknown | ((call: ApiCall) => unknown);

/**
 * 依 "METHOD /path" 回應；handler 可是固定值或函式，回傳 Reply 可指定 status。
 * 沒對應的請求回 404，並出現在 calls 裡方便除錯。
 */
export const mockApi = async (page: Page, routes: Record<string, Handler>) => {
  const calls: ApiCall[] = [];
  await page.route("**/mock-api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let body: unknown = undefined;
    try {
      body = request.postDataJSON();
    } catch {
      body = request.postData();
    }
    const call: ApiCall = {
      method: request.method(),
      path: url.pathname.replace(/^\/mock-api/, ""),
      query: Object.fromEntries(url.searchParams),
      body,
    };
    calls.push(call);

    const key = `${call.method} ${call.path}`;
    if (!(key in routes)) {
      await route.fulfill({
        status: 404,
        json: { code: 404, msg: `no mock for ${key}` },
      });
      return;
    }
    const handler = routes[key];
    const result =
      typeof handler === "function"
        ? (handler as (c: ApiCall) => unknown)(call)
        : handler;
    if (result instanceof Reply) {
      if (result.contentType === "application/json") {
        await route.fulfill({ status: result.status, json: result.body });
      } else {
        await route.fulfill({
          status: result.status,
          contentType: result.contentType,
          body: result.body as Buffer,
        });
      }
      return;
    }
    await route.fulfill({ status: 200, json: result ?? { code: 200 } });
  });
  return calls;
};

/** 等到有符合條件的請求，回傳它。 */
export const waitForCall = async (
  calls: ApiCall[],
  method: string,
  path: string,
  match: (call: ApiCall) => boolean = () => true
) => {
  await expect
    .poll(() =>
      calls.some((c) => c.method === method && c.path === path && match(c))
    )
    .toBe(true);
  return calls
    .filter((c) => c.method === method && c.path === path && match(c))
    .at(-1)!;
};

/** 自動回應 alert/confirm，回傳收到的訊息。 */
export const handleDialogs = (page: Page, accept = true) => {
  const messages: string[] = [];
  page.on("dialog", (dialog) => {
    messages.push(dialog.message());
    void (accept ? dialog.accept() : dialog.dismiss());
  });
  return messages;
};

export const list = <T>(data: T[], totalCount = data.length) => ({
  code: 200,
  msg: "ok",
  data,
  totalCount,
});
