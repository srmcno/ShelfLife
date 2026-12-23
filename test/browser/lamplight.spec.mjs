import { test, expect } from 'playwright/test';

test('room music and ambience respect mute and survive a reload with contrast', async ({ page }) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.loops = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) {
        window.loops.push(this);
        this.addEventListener('ended', () => {
          window.loops = window.loops.filter(source => source !== this);
        });
      }
      return start.apply(this, args);
    };
  });
  const loops = () => page.evaluate(() => window.loops.length);
  await page.goto('/');
  await page.locator('#tabMore').click();
  await page.locator('#traySearch').fill('music box');
  await page.locator('#musicBoxBtn').click();
  await expect(page.locator('#musicBoxBtn')).toHaveAttribute('aria-pressed', 'true');
  expect(await loops()).toBe(0);
  await page.locator('#traySearch').clear();
  await page.locator('#windowRainBtn').click();
  await expect.poll(loops).toBe(2);
  await page.locator('#muteBtn').click();
  await expect.poll(loops).toBe(0);
  await expect(page.locator('#musicBoxBtn small')).toContainText('muted');
  await page.locator('#contrastBtn').click();
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/ink-contrast/);
  await page.locator('#tabMore').click();
  await expect(page.locator('#windowRainBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#musicBoxBtn')).toHaveAttribute('aria-pressed', 'true');
  expect(await loops()).toBe(0);
  await page.locator('#muteBtn').click();
  await expect.poll(loops).toBe(2);
  await page.locator('#windowRainBtn').click();
  await expect.poll(loops).toBe(0);
});
