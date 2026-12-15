import { exerciseAvailable } from "../src/config/features";
import { expect, test } from "@playwright/test";
import { defaults } from "../src/services/storage";
import { localDay } from "../src/core/statistics";

test("scheduled custom program reminder fires once while open and stays deduplicated after reload", async ({
  page,
}) => {
  const data = defaults();
  data.programs.push({
    id: "scheduled",
    name: "My daily break",
    custom: true,
    steps: [{ exerciseId: "blink", enabled: true }],
  });
  data.reminders = [
    { id: "schedule", programId: "scheduled", enabled: true, times: ["09:00"] },
  ];
  await page.addInitScript((value) => {
    if (localStorage.getItem("eyegym.v1")) return;
    const now = new Date();
    value.reminders[0].times = [
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    ];
    localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/");
  await expect(
    page.getByText("Time for My daily break", { exact: true }),
  ).toBeVisible();
  const notice = page
    .locator(".notice")
    .filter({ hasText: "Time for My daily break" });
  await notice.getByRole("button", { name: "Dismiss", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Give your eyes a break." }),
  ).toBeVisible();
  await expect(
    page.getByText("Time for My daily break", { exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("eyegym.v1")!).reminders[0]
          .lastNotified,
    ),
  ).toBeTruthy();
});

const custom = (id: string) => ({
  id,
  name: id,
  custom: true,
  steps: [{ exerciseId: "blink" as const, enabled: true }],
});
test("home prefers a custom program; programs and daily times are managed in settings", async ({
  page,
}) => {
  const data = defaults();
  data.programs.push(custom("Morning"), custom("Evening"));
  data.settings.homeProgramId = "Evening";
  await page.addInitScript((value) => {
    if (!localStorage.getItem("eyegym.v1"))
      localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/");
  await expect(
    page
      .locator(".hero")
      .getByRole("button", { name: "Start Evening", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create a program", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  await page
    .getByLabel("Home screen program", { exact: true })
    .selectOption("Morning");
  await page.getByLabel("Program", { exact: true }).selectOption("Evening");
  await page.getByLabel("Daily time", { exact: true }).fill("09:00");
  await page.getByRole("button", { name: "Add time", exact: true }).click();
  await page.getByLabel("Daily time", { exact: true }).fill("18:30");
  await page.getByRole("button", { name: "Add time", exact: true }).click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export daily Calendar alerts", exact: true })
    .click();
  expect((await download).suggestedFilename()).toBe("eyegym-reminders.ics");
  await page.getByRole("link", { name: "Home", exact: true }).last().click();
  await expect(
    page
      .locator(".hero")
      .getByRole("button", { name: "Start Morning", exact: true }),
  ).toBeVisible();
  await page.reload();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("eyegym.v1")!),
  );
  expect(saved.reminders[0].times).toEqual(["09:00", "18:30"]);
});

test("palming uses closed eyes and wake lock is released on pause and reacquired on resume", async ({
  page,
}) => {
  test.skip(
    !exerciseAvailable("palming"),
    "Palming is unavailable in this edition.",
  );
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  await page.addInitScript((value) => {
    localStorage.setItem("eyegym.v1", JSON.stringify(value));
    const state = { requests: 0, releases: 0 };
    Object.defineProperty(window, "wakeTest", { value: state });
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          state.requests++;
          const sentinel = Object.assign(new EventTarget(), {
            released: false,
            release: async () => {
              sentinel.released = true;
              state.releases++;
              sentinel.dispatchEvent(new Event("release"));
            },
          });
          return sentinel;
        },
      },
    });
  }, data);
  await page.goto("/#exercises");
  await page
    .getByRole("button", { name: "Start exercise: Palming", exact: true })
    .click();
  await expect(
    page
      .locator(".exercise-stage")
      .getByRole("img", { name: "Palming", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await expect(
    page.getByText("Screen stays awake", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".exercise-stage .eye-logo")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (window as unknown as { wakeTest: { releases: number } }).wakeTest
            .releases,
      ),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (window as unknown as { wakeTest: { requests: number } }).wakeTest
            .requests,
      ),
    )
    .toBe(2);
});

test("calendar shows multiple daily sessions and total completed exercises", async ({
  page,
}) => {
  const data = defaults();
  const day = localDay();
  data.history = [1, 2].map((n) => ({
    id: String(n),
    programId: "quick",
    completedAt: new Date().toISOString(),
    localDay: day,
    activeSeconds: 60,
    plannedSeconds: 120,
    completedExercises: n + 1,
    totalExercises: 3,
  }));
  await page.addInitScript(
    (value) => localStorage.setItem("eyegym.v1", JSON.stringify(value)),
    data,
  );
  await page.goto("/#statistics");
  await expect(page.locator(".calendar-today .day-count")).toHaveText("2×");
  await expect(
    page.getByRole("region", { name: "Daily activity" }),
  ).toContainText("2 sessions");
  await expect(
    page.getByRole("region", { name: "Daily activity" }),
  ).toContainText("5 exercises completed");
});

test("repeated exercises use a tick instead of repeating the spoken introduction", async ({
  page,
}) => {
  const data = defaults();
  data.settings.countdown = false;
  data.programs.push({
    id: "repeat",
    name: "Repeat",
    custom: true,
    steps: [
      { exerciseId: "blink", duration: 10, enabled: true },
      { exerciseId: "blink", duration: 10, enabled: true },
    ],
  });
  await page.addInitScript((value) => {
    localStorage.setItem("eyegym.v1", JSON.stringify(value));
    const paths: string[] = [];
    Object.defineProperty(window, "spokenPaths", { value: paths });
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      paths.push(this.src);
      return original.call(this);
    };
  }, data);
  await page.goto("/");
  await page
    .locator(".hero")
    .getByRole("button", { name: "Start Repeat", exact: true })
    .click();
  await expect(page.locator(".exercise-stage.is-running")).toBeVisible({
    timeout: 20000,
  });
  await page
    .getByRole("button", { name: "Next exercise", exact: true })
    .click();
  await expect(
    page.getByText("Exercise 2 of 2", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".exercise-stage.is-running")).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { spokenPaths: string[] }).spokenPaths.filter(
          (p) => p.endsWith("/en/blink.wav"),
        ).length,
    ),
  ).toBe(1);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("eyegym.v1")!).checkpoint.guidanceHeard,
    ),
  ).toContain("intro:blink");
});
