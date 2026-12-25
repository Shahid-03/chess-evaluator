import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto(process.env.URL || "http://127.0.0.1:5173/");
  await page.waitForTimeout(1400);
  console.log(await page.innerText("#depth"));
  await page.screenshot({ path: "test-results/board.png" });
  await page.waitForSelector("#lines button");
  const board = await page.locator("#board").boundingBox();
  for (const y of [6.5, 4.5])
    await page.mouse.click(
      board.x + (board.width * 4.5) / 8,
      board.y + (board.height * y) / 8,
    );
  await page.waitForSelector("#badge em");
  assert.match(await page.innerText("#feedback"), /Book/);
  await page.click("#prev");
  await page.click("#next");
  await page.click("#reset");
  await page.click("#clear");
  await page.click("#sample");
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "test-results/sample.png" });
  await page.click("#last");
  assert.equal(await page.innerText("#verdict"), "Checkmate");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#prev");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  console.log(
    await page.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
    ]),
  );
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.click("#load");
  await page.fill("textarea", "1. e4 e5 2. Nf3 Nc6");
  await page.click("#submit");
  await page.click("#first");
  await page.waitForSelector("#lines button");

  await page.locator("#lines button").nth(1).click();
  await page.click("#first");
  await page.click("#last");
  await page.click("#load");
  await page.fill("textarea", "7k/P7/8/8/8/8/8/7K w - - 0 1");
  await page.click("#submit");
  await page.locator("#board").scrollIntoViewIfNeeded();
  const mobile = await page.locator("#board").boundingBox();
  for (const rank of [1.5, 0.5]) {
    await page.mouse.click(
      mobile.x + mobile.width / 16,
      mobile.y + (mobile.height * rank) / 8,
    );
  }
  await page.click('[data-piece="q"]');
  await page.waitForSelector("piece.white.queen");
  assert.match(await page.innerText("#moves"), /a8=/);
  assert.equal(await page.locator("piece.white.queen").count(), 1);
} finally {
  await browser.close();
}
