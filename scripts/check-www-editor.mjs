#!/usr/bin/env node
// Smoke test of the local Astro server. A fresh browser context keeps user drafts intact.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
try {
  const origin = "http://127.0.0.1:4103";
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text().slice(0, 140));
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().startsWith(origin)) {
      errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    }
  });
  const editor = page.locator("#cv-editeur");
  const tool = (name) => editor.locator(`[data-action="${name}"]`);
  await page.goto(origin);
  await tool("launch").waitFor();
  const wallet = page.getByRole("link", { name: "Mon Wallet", exact: true });
  assert.equal(
    await wallet.getAttribute("href"),
    "http://127.0.0.1:4100/auth/login?surface=wallet",
  );
  for (const width of [320, 390, 768, 1024, 1479]) {
    await page.setViewportSize({ width, height: 960 });
    assert(await wallet.isVisible());
    assert.equal(await page.locator("html").evaluate((root) => root.scrollWidth), width);
  }
  const title = page.locator("h1");
  const art = page.locator(".n-cv-mark");
  for (const profile of ["retraite", "independants"]) {
    const card = page.locator(`.n-profile-card[href="#${profile}"]`);
    await card.hover();
    await title.hover();
    assert.equal(await art.getAttribute("data-skin"), profile);
    assert.equal(
      await art.locator(".n-cv-person").evaluate((img) => img.src),
      await card.locator("img").evaluate((img) => img.src),
    );
    assert.equal(new URL(page.url()).hash, "");
  }
  const original = await title.innerText();
  await tool("launch").click();
  await tool("text").click();
  await title.click();
  const first = editor.locator("textarea").first();
  const change = async () => {
    await first.fill("Mon essai");
    await first.blur();
    assert.match(await title.innerText(), /^Mon essai/);
  };
  await change();
  await page.keyboard.press("Control+z");
  assert.equal(await title.innerText(), original);
  await change();
  await tool("components").click();
  assert((await editor.locator("[draggable=true]").count()) > 0);
  await tool("screens").click();
  await editor.locator('[data-width="390"]').click();
  const mobile = page.frameLocator('iframe[title="Maquette à la largeur choisie"]');
  await mobile.locator("#cv-editeur").waitFor({ state: "attached" });
  assert.equal(await mobile.locator("html").evaluate((root) => root.clientWidth), 390);
  assert.match(await mobile.locator("h1").innerText(), /^Mon essai/);
  await page.reload();
  await tool("launch").waitFor();
  assert.match(await title.innerText(), /^Mon essai/);
  for (const path of ["/bilan-3e-pilier", "/articles/page/2"]) {
    await page.goto(origin + path);
    await tool("launch").click();
    await tool("text").click();
    await title.click();
    assert(await first.isVisible(), path);
    assert.doesNotMatch(await title.innerText(), /^Mon essai/);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Nitro, Wallet, édition, annulation, composants, aperçu mobile et brouillons par page vérifiés.",
  );
} finally {
  await browser.close();
}
