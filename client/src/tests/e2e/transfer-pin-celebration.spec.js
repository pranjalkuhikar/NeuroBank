import { expect, test } from "@playwright/test";

test("new user sets 4-digit PIN popup and sees Congratulations sticker after transfer", async ({
  page,
}) => {
  let hasPin = false;

  await page.route("**/api/auth/profile", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          _id: "user-e2e-1",
          email: "ada@example.com",
          fullName: { firstName: "Ada", lastName: "Lovelace" },
          hasPin,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      }),
    });
  });

  await page.route("**/api/auth/pin", async (route) => {
    hasPin = true;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Transaction PIN saved successfully",
        hasPin: true,
        user: {
          _id: "user-e2e-1",
          email: "ada@example.com",
          fullName: { firstName: "Ada", lastName: "Lovelace" },
          hasPin: true,
        },
      }),
    });
  });

  await page.route("**/api/account/getAccount", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        account: {
          _id: "acc-e2e-1",
          accountNumber: "987600001111",
          balance: 10000,
          currency: "INR",
          status: "active",
          accountType: "saving",
        },
      }),
    });
  });

  await page.route("**/api/transition/history/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ transitions: [] }),
    });
  });

  await page.route("**/api/transition/createTransition", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.pin).toBe("1234");
    expect(body.note).toBe("Coffee");
    expect(body.amount).toBe(500);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Transition created successfully",
        transition: {
          _id: "tx-e2e-999",
          amount: 500,
          note: "Coffee",
          status: "completed",
        },
      }),
    });
  });

  // 1. Visit dashboard as a user without a PIN -> popup appears automatically
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Create your 4-digit PIN" }),
  ).toBeVisible();

  // 2. Save 4-digit PIN (e.g. 1234)
  await page.getByLabel("4-digit PIN", { exact: true }).fill("1234");
  await page.getByLabel("Confirm 4-digit PIN").fill("1234");
  await page.getByRole("button", { name: "Save 4-digit PIN" }).click();

  await expect(
    page.getByRole("heading", { name: "Create your 4-digit PIN" }),
  ).toBeHidden();

  // 3. Navigate to Transfer, enter details, verify PIN, and confirm
  await page.goto("/transfer");
  await page.getByLabel("Recipient account number").fill("987699998888");
  await page.getByLabel("Transfer amount").fill("500");
  await page.getByLabel("Transfer note").fill("Coffee");
  await page.getByRole("button", { name: "Review Transaction" }).click();

  await page.getByLabel("Enter 4-digit Transaction PIN").fill("1234");
  await page.getByRole("button", { name: "Confirm transfer" }).click();

  // 4. Verify Transfer Complete + Congratulations sticker & emojis
  await expect(
    page.getByRole("heading", { name: "Transfer Complete" }),
  ).toBeVisible();
  await expect(page.getByText("Congratulations!")).toBeVisible();
  await expect(page.getByText("#tx-e2e-999")).toBeVisible();
});
