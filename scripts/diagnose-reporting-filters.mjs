import process from "node:process";
import { chromium } from "@playwright/test";

const baseURL = process.env.REPORTING_URL ?? "http://127.0.0.1:5173";
const prompt =
  process.env.REPORT_PROMPT ??
  "Create a calls-by-agent report filtered to calls where disposition is not null.";
const headless = process.env.HEADLESS !== "false";

const browser = await chromium.launch({ headless });
const page = await browser.newPage();
const startedAt = Date.now();

const elapsed = () => `${Date.now() - startedAt}ms`;
const log = (event, details) =>
  process.stdout.write(
    `${JSON.stringify({ at: elapsed(), event, ...details })}\n`,
  );

const requestStarts = new Map();
page.on("request", (request) => {
  if (!request.url().startsWith(baseURL)) {
    requestStarts.set(request, Date.now());
  }
});
page.on("response", (response) => {
  const request = response.request();
  const started = requestStarts.get(request);
  if (started !== undefined) {
    log("response", {
      status: response.status(),
      durationMs: Date.now() - started,
      url: response.url(),
    });
  }
});

async function readState() {
  const edit = page.getByRole("button", { name: "Edit filters", exact: true });
  const summary = page.locator("button").filter({ hasText: /^Applied:/ });
  const apply = page.getByRole("button", {
    name: "Apply filters",
    exact: true,
  });
  const editPresent = (await edit.count()) > 0;
  const summaryPresent = (await summary.count()) > 0;

  return {
    editPresent,
    editDisabled: editPresent ? await edit.first().isDisabled() : null,
    summaryPresent,
    summaryDisabled: summaryPresent ? await summary.first().isDisabled() : null,
    summaryText: summaryPresent
      ? (await summary.first().textContent())?.replace(/\s+/g, " ").trim()
      : null,
    popoverOpen: (await apply.count()) > 0 && (await apply.first().isVisible()),
    visibleRules: await page.locator(".queryBuilder .rule").count(),
  };
}

let previousState = "";
async function logState(event = "state") {
  const state = await readState();
  const serialized = JSON.stringify(state);
  if (serialized !== previousState || event !== "state") {
    previousState = serialized;
    log(event, state);
  }
  return state;
}

async function waitForState(predicate, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await logState();
    if (predicate(state)) return state;
    await page.waitForTimeout(100);
  }
  throw new Error(
    `Timed out after ${timeoutMs}ms; last state: ${previousState}`,
  );
}

async function physicalClick(buttonText) {
  const button = page
    .getByRole("button", { name: buttonText, exact: true })
    .first();
  const box = await button.boundingBox();
  if (!box) throw new Error(`Button "${buttonText}" is not visible`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

try {
  await page.goto(`${baseURL}/reporting`);
  const initialState = await logState("page-loaded");

  await page
    .getByRole("textbox", { name: "Ask reporting assistant" })
    .fill(prompt);
  await page.getByRole("button", { name: "Send" }).click();
  log("prompt-submitted", { prompt });

  const firstSummaryState = await waitForState(
    (state) =>
      state.summaryPresent && state.summaryText !== initialState.summaryText,
    120_000,
  );

  await physicalClick("Edit filters");
  await page.waitForTimeout(250);
  const firstClickState = await logState("first-edit-click");

  if (!firstClickState.popoverOpen) {
    await waitForState((state) => state.editDisabled === false, 30_000);
    await physicalClick("Edit filters");
    await page.waitForTimeout(250);
    await logState("edit-click-after-loading");
  }

  await page.keyboard.press("Escape");
  await waitForState((state) => !state.popoverOpen, 5_000);
  const summary = page
    .locator("button")
    .filter({ hasText: /^Applied:/ })
    .first();
  await summary.click();
  const summaryClickState = await waitForState(
    (state) => state.popoverOpen,
    5_000,
  );
  await logState("summary-click");

  log("diagnosis", {
    firstEditWasDisabled: firstSummaryState.editDisabled,
    firstEditOpenedPopover: firstClickState.popoverOpen,
    summaryOpenedPopover: summaryClickState.popoverOpen,
    conclusion:
      firstSummaryState.editDisabled && !firstClickState.popoverOpen
        ? "The first Edit filters click was blocked by loading state."
        : !firstClickState.popoverOpen && summaryClickState.popoverOpen
          ? "The two opening paths behave differently even when Edit filters is enabled."
          : firstClickState.popoverOpen === summaryClickState.popoverOpen
            ? "Both opening paths behaved the same in this run."
            : "The opening paths ended in different states.",
  });
} finally {
  await browser.close();
}
