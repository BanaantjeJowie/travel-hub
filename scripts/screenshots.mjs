import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://192.168.0.115:3100";
const EMAIL = process.env.OWNER_EMAIL ?? "owner@travelhub.local";
const PASSWORD = process.env.OWNER_PASSWORD;
if (!PASSWORD) {
  console.error("Set OWNER_PASSWORD voordat je dit script uitvoert.");
  process.exit(1);
}
const OUT = "screenshots4";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log("shot", name);
}

// Light
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await shot(page, "light-home");
await page.goto(BASE + "/travels/demo-alpen", { waitUntil: "networkidle" });
await shot(page, "light-trip");

// Dark
await page.evaluate(() => {
  localStorage.setItem("th-theme", "dark");
  document.documentElement.classList.add("dark");
});
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await shot(page, "dark-home");
await page.goto(BASE + "/travels/demo-alpen", { waitUntil: "networkidle" });
await shot(page, "dark-trip");
await page.goto(BASE + "/travels", { waitUntil: "networkidle" });
await shot(page, "dark-travels");

// Admin dark
await page.goto(BASE + "/login", { waitUntil: "networkidle" });
await page.fill("#email", EMAIL);
await page.fill("#password", PASSWORD);
await page.click('button[type="submit"]');
await page.waitForURL("**/admin", { timeout: 20000 });
await shot(page, "dark-admin");

await browser.close();
console.log("done");
