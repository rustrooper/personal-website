import { expect, test } from "@playwright/test";

test("copy waits for Clipboard API and uses the entire canonical string", async ({
  page,
  request,
  baseURL,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => errors.push(request.url()));
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin)
      errors.push(request.url());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) =>
          new Promise<void>((resolve) => {
            Object.assign(window, { copied: text, finishCopy: resolve });
          }),
      },
    });
  });
  await page.goto("/");
  await expect(
    page.locator(".agent-document,[data-copy-markdown]"),
  ).toHaveCount(0);
  await page.getByRole("switch", { name: "Agent Mode" }).click();
  await expect(page.getByRole("button")).toHaveCount(1);
  const copy = page.getByRole("button");
  await expect(copy).toHaveText("Copy");
  const initialBox = await copy.boundingBox();
  const documentBox = await page.locator(".agent-document").boundingBox();
  await copy.press("Enter");
  const file = await (await request.get("/portfolio.md")).text();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "copied")))
    .toBe(file);
  expect(await page.locator(".agent-document code").textContent()).toBe(file);
  const status = page.locator(".agent-status[role=status]");
  await expect(status).toBeEmpty();
  await expect(copy).toHaveText("Copy");
  await page.evaluate(() => Reflect.get(window, "finishCopy")());
  await expect(copy).toHaveText("Copied");
  await expect(status).toHaveText("Портфолио скопировано");
  await expect(copy).toBeFocused();
  expect(await copy.boundingBox()).toEqual(initialBox);
  expect(await page.locator(".agent-document").boundingBox()).toEqual(
    documentBox,
  );
  await expect(copy).toHaveText("Copy");
  await expect(status).toBeEmpty();
  expect(errors).toEqual([]);
});

for (const unavailable of [true, false]) {
  test(`copy fallback and retry when API is ${unavailable ? "absent" : "denied"}`, async ({
    page,
  }) => {
    await page.addInitScript((missing) => {
      let attempt = 0;
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: missing
          ? undefined
          : {
              async writeText() {
                if (++attempt === 1)
                  throw new DOMException("Denied", "NotAllowedError");
              },
            },
      });
    }, unavailable);
    await page.goto("/agent/");
    const copy = page.getByRole("button");
    await copy.press("Enter");
    const status = page.locator(".agent-status[role=status]");
    await expect(status).toHaveText(
      "Не удалось скопировать текст. Выделите его вручную.",
    );
    await expect(copy).toHaveText("Copy");
    await expect(status).not.toHaveClass(/sr-only/);
    await expect(copy).toBeFocused();
    await expect(page.locator("main a, [download]")).toHaveCount(0);
    expect(
      await page
        .locator(".agent-document")
        .evaluate((node) => getComputedStyle(node).userSelect),
    ).not.toBe("none");
    await copy.press("Enter");
    await expect(status).toHaveText(
      unavailable ? /Не удалось скопировать/ : "Портфолио скопировано",
    );
    await expect(copy).toHaveText(unavailable ? "Copy" : "Copied");
    await expect(copy).toBeFocused();
  });
}

test("real clipboard contains the Markdown in Chromium", async ({
  page,
  context,
  browserName,
  request,
}) => {
  test.skip(
    browserName !== "chromium",
    "Clipboard read permission is supported in Chromium.",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/agent/");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator(".agent-status")).toHaveText(
    "Портфолио скопировано",
  );
  const actual = await page.evaluate(() => navigator.clipboard.readText());
  expect(actual.replace(/\r\n/g, "\n")).toBe(
    await (await request.get("/portfolio.md")).text(),
  );
});
