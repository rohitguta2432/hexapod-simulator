// Records a ~16s demo of the running sim (localhost:3000) to videos/*.webm
// using system Chrome, switching gaits mid-recording for the demo arc.
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: "videos", size: { width: 1280, height: 720 } },
});
const page = await ctx.newPage();
await page.goto("http://localhost:4710", { waitUntil: "networkidle" });
await page.waitForSelector("canvas");
await page.waitForTimeout(2500);
await page.screenshot({ path: "videos/check.png" });
await page.waitForTimeout(3000); // tripod
await page.click("text=RIPPLE");
await page.waitForTimeout(5000); // ripple
await page.click("text=WAVE");
await page.waitForTimeout(5500); // wave
const path = await page.video().path();
await ctx.close();
await browser.close();
console.log("VIDEO:" + path);
