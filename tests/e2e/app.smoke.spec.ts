import { expect, test } from "@playwright/test";

test("core routes, sidebar navigation, and theme toggle work", async ({
  page,
}) => {
  await page.goto("/reporting");
  await expect(page).toHaveURL(/\/reporting$/);
  await expect(page.getByRole("heading", { name: "Reporting" })).toBeVisible();

  await page.getByRole("link", { name: "Drilldowns" }).click();
  await expect(page).toHaveURL(/\/drilldowns$/);
  await expect(page.getByRole("heading", { name: "Drilldowns" })).toBeVisible();

  await page.getByRole("link", { name: "Chat" }).click();
  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Ask Acme assistant" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Custom Reports" }).click();
  await expect(page).toHaveURL(/\/custom-reports$/);
  await expect(
    page.getByRole("heading", { name: "Custom Reports" }),
  ).toBeVisible();

  const root = page.locator("html");
  const startedDark = await root.evaluate((element) =>
    element.classList.contains("dark"),
  );
  await page
    .getByRole("button", { name: /Switch to (dark|light) theme/ })
    .click();
  await expect
    .poll(() => root.evaluate((element) => element.classList.contains("dark")))
    .toBe(!startedDark);

  await page.getByRole("link", { name: "Reporting" }).click();
  await expect(page).toHaveURL(/\/reporting$/);
});

test("chat route loads directly", async ({ page }) => {
  await page.goto("/chat");
  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();
});
