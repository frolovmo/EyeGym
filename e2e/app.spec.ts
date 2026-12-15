import { exerciseAvailable } from "../src/config/features";
import { expect, test } from "@playwright/test";
import { defaults } from "../src/services/storage";

test("navigation, preferences, language, and theme survive a reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Give your eyes a break." }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Exercises", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", { name: "Preview movement", exact: true })
    .first()
    .click();
  await expect(page.locator(".trajectory-preview .tracking-dot")).toBeVisible();
  await page
    .getByRole("button", { name: "Preview movement", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Duration: Gentle blinking", { exact: true })
    .fill("45");
  if (exerciseAvailable("temple")) {
    await page
      .getByRole("switch", { name: "Enabled: Temple massage", exact: true })
      .check();
  }
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Language", { exact: true }).selectOption("ru");
  await expect(
    page.getByRole("heading", { name: "Так, как удобно вам." }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("eyegym.v1")!),
  );
  expect(saved.preferences.blink.duration).toBe(45);
  expect(saved.preferences.temple.enabled).toBe(exerciseAvailable("temple"));
  expect(errors).toEqual([]);
});

test("custom program can reorder, disable, save and start its resolved sequence", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", { name: "Create a program", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Program name").fill("Evening rest");
  await dialog
    .getByLabel("Add an exercise", { exact: true })
    .selectOption("relax");
  await dialog
    .getByRole("button", { name: "Move up: Eyes at rest", exact: true })
    .click();
  await dialog
    .getByRole("switch", { name: "Enabled: Gentle blinking", exact: true })
    .uncheck();
  await dialog
    .getByRole("button", { name: "Save program", exact: true })
    .click();
  await page.getByRole("link", { name: "Home", exact: true }).last().click();
  await expect(
    page.getByRole("heading", { name: "Evening rest" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start break: Evening rest", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Eyes at rest", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Exercise 1 of 1", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".bottom-nav")).toHaveCount(0);
});

test("completed exercise persists once; interrupted sessions recover paused", async ({
  page,
}) => {
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  data.preferences.blink.duration = 10;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("eyegym.v1"))
      localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/#exercises");
  await page
    .getByRole("button", {
      name: "Start exercise: Gentle blinking",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  page.on("dialog", (dialog) => {
    void dialog.accept();
  });
  await page.reload();
  await page
    .getByRole("link", { name: "Home", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", { name: "Continue break", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Take your time" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little better, a little lighter." }),
  ).toBeVisible({ timeout: 18000 });
  await expect
    .poll(async () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("eyegym.v1")!).history.length,
      ),
    )
    .toBe(1);
  await page.getByRole("button", { name: "Back to home", exact: true }).click();
  await page.reload();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("eyegym.v1")!).history.length,
    ),
  ).toBe(1);
});

test("installed service worker supports offline reload, narration assets and a complete break", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Playwright WebKit does not expose service workers; verify iOS install on a real device.",
  );
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  data.preferences.blink.duration = 10;
  await page.addInitScript((value) => {
    if (!localStorage.getItem("eyegym.v1"))
      localStorage.setItem("eyegym.v1", JSON.stringify(value));
  }, data);
  await page.goto("/");
  await expect(
    page.getByText("Ready for offline breaks", { exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page.reload();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Give your eyes a break." }),
  ).toBeVisible();
  expect(
    await page.evaluate(async () => {
      const response = await fetch("./audio/ru/focus.wav");
      return response.ok && (await response.arrayBuffer()).byteLength > 1000;
    }),
  ).toBe(true);
  await page
    .getByRole("link", { name: "Exercises", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", {
      name: "Start exercise: Gentle blinking",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little better, a little lighter." }),
  ).toBeVisible({ timeout: 18000 });
});

test("reduced-motion and small landscape layouts remain usable", async ({
  page,
}) => {
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  await page.addInitScript(
    (value) => localStorage.setItem("eyegym.v1", JSON.stringify(value)),
    data,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/#exercises");
  await page
    .getByRole("button", { name: "Start exercise: Side to side", exact: true })
    .click();
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await expect(
    page.getByText(
      "Reduced motion is on. Follow the text cues at your own pace.",
    ),
  ).toBeVisible();
  await expect(page.locator(".tracking-dot")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("visibility interruption pauses and never resumes automatically", async ({
  page,
}) => {
  const data = defaults();
  data.settings.voice = false;
  data.settings.countdown = false;
  await page.addInitScript(
    (value) => localStorage.setItem("eyegym.v1", JSON.stringify(value)),
    data,
  );
  await page.goto("/#exercises");
  await page
    .getByRole("button", {
      name: "Start exercise: Gentle blinking",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Start break", exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(
    page.getByRole("heading", { name: "Take your time" }),
  ).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("eyegym.v1")!).checkpoint.status,
    ),
  ).toBe("PAUSED");
});

test("spoken introduction finishes before exercise timing begins", async ({
  page,
}) => {
  const data = defaults();
  data.settings.countdown = false;
  await page.addInitScript(
    (value) => localStorage.setItem("eyegym.v1", JSON.stringify(value)),
    data,
  );
  await page.goto("/#exercises");
  await page
    .getByRole("button", {
      name: "Start exercise: Gentle blinking",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Get comfortable" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("eyegym.v1")!).checkpoint.activeMs,
    ),
  ).toBe(0);
  await expect(page.locator(".exercise-stage.is-running")).toBeVisible({
    timeout: 20000,
  });
  await expect(
    page.getByText("Audio is unavailable. Follow the written instructions."),
  ).toHaveCount(0);
});
