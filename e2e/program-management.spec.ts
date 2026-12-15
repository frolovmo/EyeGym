import { featureConfig, exerciseAvailable } from "../src/config/features";
import { expect, test } from "@playwright/test";
import { defaults } from "../src/services/storage";

test("create two custom programs, select built-in defaults, and delete each custom program", async ({
  page,
}) => {
  await page.goto("/#settings");
  for (const name of ["My program", "My program 2"]) {
    await page
      .getByRole("button", { name: "Create a program", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Program name")).toHaveValue(name);
    await dialog
      .getByRole("button", { name: "Save program", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: `Delete program: ${name}`,
        exact: true,
      }),
    ).toBeVisible();
  }
  const selector = page.getByLabel("Home screen program", { exact: true });
  for (const id of ["quick", "daily", "relief", "extended", "strabismus"])
    await expect(selector.locator(`option[value="${id}"]`)).toHaveCount(
      featureConfig.programs[id as keyof typeof featureConfig.programs] ? 1 : 0,
    );
  await selector.selectOption("extended");
  await page.getByRole("link", { name: "Home", exact: true }).last().click();
  await expect(
    page
      .locator(".hero")
      .getByRole("button", { name: "Start Slow down", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  const ids = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("eyegym.v1")!)
      .programs.filter((p: { custom?: boolean }) => p.custom)
      .map((p: { id: string }) => p.id),
  );
  await selector.selectOption(ids[1]);
  page.on("dialog", (d) => {
    void d.accept();
  });
  await page
    .getByRole("button", { name: "Delete program: My program 2", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Delete program: My program",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete program: My program", exact: true })
    .click();
  await page.reload();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("eyegym.v1")!).programs.filter(
          (p: { custom?: boolean }) => p.custom,
        ).length,
    ),
  ).toBe(0);
  await page.getByRole("link", { name: "Home", exact: true }).last().click();
  await expect(
    page
      .locator(".hero")
      .getByRole("button", { name: "Take a quick break", exact: true }),
  ).toBeVisible();
});

test("strabismus preset and marked exercises require a prescribed plan before starting", async ({
  page,
}) => {
  test.skip(
    !featureConfig.programs.strabismus ||
      !exerciseAvailable("convergence") ||
      !exerciseAvailable("jumpConvergence"),
    "Clinical features are disabled in this edition.",
  );
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("eyegym.v1"))
      localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/#settings");
  await page
    .getByLabel("Home screen program", { exact: true })
    .selectOption("strabismus");
  await page.getByRole("link", { name: "Home", exact: true }).last().click();
  await page
    .locator(".hero")
    .getByRole("button", {
      name: "Start Strabismus / orthoptic plan",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(
    "preset timings are editable placeholders",
  );
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".training-page")).toHaveCount(0);
  await page
    .locator(".hero")
    .getByRole("button", {
      name: "Start Strabismus / orthoptic plan",
      exact: true,
    })
    .click();
  await dialog
    .getByRole("button", { name: "Use my prescribed plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Smooth convergence", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".training-heading .clinical-badge")).toHaveText(
    "Strabismus · clinician-guided",
  );
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await expect(page.locator(".exercise-stage")).toContainText(
    "Use the real targets",
  );
  await expect(page.locator(".tracking-dot")).toHaveCount(0);
});

test("exercise library separates and marks the clinical exercises", async ({
  page,
}) => {
  test.skip(
    !featureConfig.programs.strabismus ||
      !exerciseAvailable("convergence") ||
      !exerciseAvailable("jumpConvergence"),
    "Clinical features are disabled in this edition.",
  );
  await page.goto("/#exercises");
  await expect(
    page.getByRole("heading", {
      name: "Strabismus / orthoptic exercises",
      exact: true,
    }),
  ).toBeVisible();
  for (const name of ["Smooth convergence", "Jump convergence"]) {
    const card = page
      .locator(".exercise-card")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(card.locator(".clinical-badge")).toBeVisible();
    await card
      .getByRole("button", { name: `Start exercise: ${name}`, exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
  }
});
