// Playwright driver for the headless export harness.
//
// Playwright is a regular dependency, but its Chromium browser is a separate
// one-time download (`npx playwright install chromium`) — detect the missing
// pieces and fail with the exact command to run instead of a stack trace.

export async function launchBrowser({ width, height }) {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    throw new Error(
      "playwright is not installed (it powers the headless export).\n" +
        "  npm install playwright\n" +
        "  npx playwright install chromium"
    );
  }

  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    if (/Executable doesn't exist|playwright install/i.test(String(err?.message))) {
      throw new Error(
        "Playwright's Chromium browser is not installed. One-time setup:\n" +
          "  npx playwright install chromium"
      );
    }
    throw err;
  }

  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  return {
    page,
    userAgent: await page.evaluate(() => navigator.userAgent),
    close: () => browser.close(),
  };
}
