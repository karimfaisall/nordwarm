/**
 * Films the demo for the README: a crash, the approval and the booking.
 * Needs ffmpeg, and the website and the API running with the scripted model:
 * npm run film
 */
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';

const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000';
const output = path.resolve(import.meta.dirname, '../../../docs/demo.gif');

const FRAMES_PER_SECOND = 10;
const WIDTH = 960;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.addInitScript(showCursor);
await page.goto(`${siteUrl}/en`);
await page.mouse.move(700, 330);

const folder = await mkdtemp(path.join(tmpdir(), 'film-'));
try {
  await film(page, folder, () => play(page));
  const input = ['-f', 'concat', '-i', path.join(folder, 'frames.txt')];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...input, '-vf', gifFilter(), output]);
} finally {
  await browser.close();
  await rm(folder, { recursive: true });
}

async function play(page: Page) {
  const main = page.getByRole('main');
  await page.waitForTimeout(1500);
  await click(page, page.getByRole('button', { name: 'Start the conversation' }));
  await page.evaluate(() => scrollTo({ top: 290, behavior: 'smooth' }));
  await page.getByText('Searching the manual…').waitFor();
  await page.waitForTimeout(500);

  await click(page, main.getByRole('button', { name: 'Crash it now' }).filter({ visible: true }));
  await page.getByText('Nothing was booked twice.').waitFor();
  await page.getByText('Waiting for staff approval').waitFor();
  await page.waitForTimeout(2000);

  await click(page, main.getByRole('link', { name: 'Staff' }));
  await page.waitForTimeout(1800);
  await click(page, page.getByRole('button', { name: 'Approve €180' }).filter({ visible: true }));
  await page.getByRole('heading', { name: 'Visit approved and booked' }).waitFor();
  await page.waitForTimeout(3000);
}

/** Moves the mouse there like a hand would, so viewers can follow it. */
async function click(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(700);
  await target.click();
}

/** Takes pictures until the scene is over and notes how long each one lasts. */
async function film(page: Page, folder: string, scene: () => Promise<void>) {
  let isOver = false;
  const ending = scene().finally(() => (isOver = true));
  const frames: string[] = [];
  while (!isOver) {
    const startedAt = performance.now();
    const file = `${frames.length}.png`;
    await page.screenshot({ path: path.join(folder, file) });
    const rest = 1000 / FRAMES_PER_SECOND - (performance.now() - startedAt);
    if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest));
    frames.push(`file '${file}'\nduration ${(performance.now() - startedAt) / 1000}`);
  }
  await ending;
  await writeFile(path.join(folder, 'frames.txt'), frames.join('\n'));
}

function gifFilter(): string {
  const colours = 'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none';
  return `fps=${FRAMES_PER_SECOND},scale=${WIDTH}:-1:flags=lanczos,${colours}:diff_mode=rectangle`;
}

/** Runs in the page. Screenshots do not contain the mouse, so the page draws one. */
function showCursor() {
  addEventListener('DOMContentLoaded', () => {
    const cursor = document.createElement('div');
    cursor.style.cssText = `position: fixed; z-index: 99; left: 0; top: 0; width: 22px; height: 22px;
      margin: -11px; border-radius: 50%; background: rgb(14 32 64 / 45%); border: 2px solid white;
      pointer-events: none; transition: translate 0.5s ease-in-out, scale 0.12s;`;
    document.documentElement.append(cursor);
    addEventListener('mousemove', (event) => {
      cursor.style.translate = `${event.clientX}px ${event.clientY}px`;
    });
    addEventListener('mousedown', () => (cursor.style.scale = '0.7'));
    addEventListener('mouseup', () => setTimeout(() => (cursor.style.scale = '1'), 150));
  });
}
