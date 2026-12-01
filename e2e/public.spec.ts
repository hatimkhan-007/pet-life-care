/**
 * End-to-end tests. Need the full stack running (docker compose up, migrated + seeded DB).
 * STATUS: written, NOT executed in the authoring sandbox.
 */
import { expect, test } from "@playwright/test";

test("home page shows clinic name and booking call-to-action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /book (an )?appointment/i }).first()).toBeVisible();
  await expect(page.getByText(/Dr\. Umair Khan/)).toBeVisible();
});

test("no fabricated rating or testimonials on the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/250\+/)).toHaveCount(0);
  await expect(page.getByText(/4\.8/)).toHaveCount(0);
});

test("booking form validates required fields", async ({ page }) => {
  await page.goto("/booking");
  await page.getByRole("button", { name: /request appointment/i }).click();
  await expect(page.getByText(/choose a service/i)).toBeVisible();
});

test("admin area redirects anonymous visitors to sign-in", async ({ page }) => {
  await page.goto("/admin/customers");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("contact page shows a map and the address", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByText(/Raiwind Road/).first()).toBeVisible();
  await expect(page.locator(".leaflet-container")).toBeVisible();
});

test("mobile layout has no horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
