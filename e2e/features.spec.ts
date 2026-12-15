import { expect, test } from "@playwright/test";
import { exerciseIds } from "../src/core/models";
import { defaults } from "../src/services/storage";
import { exerciseAvailable, featureConfig } from "../src/config/features";
import en from "../src/i18n/en.json" with { type: "json" };

test("edition properties control library, settings and program editor availability", async ({
  page,
}) => {
  await page.goto("/#exercises");
  for (const id of exerciseIds)
    await expect(
      page.getByRole("heading", { name: en.e[id].name, exact: true }),
    ).toHaveCount(exerciseAvailable(id) ? 1 : 0);
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  for (const id of exerciseIds)
    await expect(
      page.locator(".preference-detail").filter({ hasText: en.e[id].name }),
    ).toHaveCount(exerciseAvailable(id) ? 1 : 0);
  await page
    .getByRole("button", { name: "Create a program", exact: true })
    .click();
  const select = page
    .getByRole("dialog")
    .getByLabel("Add an exercise", { exact: true });
  for (const id of exerciseIds)
    await expect(select.locator(`option[value="${id}"]`)).toHaveCount(
      exerciseAvailable(id) ? 1 : 0,
    );
  const response = await page.request.get("/feature-manifest.json");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual(featureConfig);
});

test("unsupported saved programs and sessions are preserved but cannot be resumed or selected", async ({
  page,
}) => {
  const disabled = exerciseIds.find((id) => !exerciseAvailable(id));
  test.skip(!disabled, "This edition enables every exercise.");
  const data = defaults();
  data.programs.push({
    id: "archived",
    custom: true,
    name: "Saved advanced routine",
    steps: [
      { exerciseId: "blink", enabled: true },
      { exerciseId: disabled!, enabled: true },
    ],
  });
  data.settings.homeProgramId = "archived";
  data.checkpoint = {
    id: "old-session",
    programId: "archived",
    programName: "Saved advanced routine",
    steps: [{ exerciseId: disabled!, duration: 30, speed: 1 }],
    status: "PAUSED",
    resumeStatus: "RUNNING",
    index: 0,
    elapsedMs: 1000,
    activeMs: 1000,
    completed: [],
    countdownMs: 0,
    awaitingInstruction: false,
    revision: 1,
    guidanceHeard: [],
    countdown: false,
    autoNext: true,
  };
  await page.addInitScript((value) => {
    if (!localStorage.getItem("eyegym.v1"))
      localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue break", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "This saved session uses unavailable features. You can discard it or resume it in an edition that supports those exercises.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  await expect(
    page
      .getByLabel("Home screen program", { exact: true })
      .locator('option[value="archived"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Customize: Saved advanced routine",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "Some saved programs use features unavailable in this edition. They are preserved when you export a backup.",
      { exact: true },
    ),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  expect((await downloadPromise).suggestedFilename()).toContain(
    "eyegym-backup",
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("eyegym.v1")!),
  );
  expect(
    saved.programs.find((p: { id: string }) => p.id === "archived"),
  ).toEqual(data.programs.at(-1));
  expect(saved.checkpoint).toEqual(data.checkpoint);
  await page.goto("/#program/archived");
  await expect(page.locator(".training-page")).toHaveCount(0);
  await expect(
    page.getByText("This page is unavailable.", { exact: true }),
  ).toBeVisible();
});
